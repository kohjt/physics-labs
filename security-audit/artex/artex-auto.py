#!/usr/bin/env python3
"""artex-auto — orchestrate one authorized ARTEX task and preserve evidence.

Safety posture:
- Fixed target (physics-labs); refuses other hosts.
- Requires AUTHORIZED=kohjt:physics-labs.
- Talks only to a loopback ARTEX API (unless --allow-remote is explicitly set).
- Never stores the admin password or JWT on disk.
- Pauses the task on timeout, scope violation, or Ctrl-C.
- Does not start Docker; use run-isolated.sh to launch the isolated stack.

This tool automates an authorized defensive assessment. It does not bypass the
ARTEX guard/intercept rules; configure those before starting the task.
"""
from __future__ import annotations

import argparse
import getpass
import hashlib
import json
import os
import sqlite3
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_TARGET = "https://kohjt.github.io/physics-labs/"
DEFAULT_BASE = "http://127.0.0.1:8787"
TERMINAL = {"done", "failed", "timeout", "stopped"}
AUTHORIZATION = "kohjt:physics-labs"


class ApiError(RuntimeError):
    def __init__(self, status: int, message: str):
        super().__init__(f"HTTP {status}: {message}" if status else message)
        self.status = status


class Api:
    def __init__(self, base: str, timeout: int = 20):
        self.base = base.rstrip("/")
        self.timeout = timeout
        self.token = ""

    def _request(self, method: str, path: str, body=None, raw=False):
        url = self.base + path
        data = None
        headers = {"Accept": "text/markdown, application/json"}
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        if self.token:
            headers["Authorization"] = "Bearer " + self.token
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                payload = resp.read().decode("utf-8", "replace")
                if raw:
                    return payload
                return json.loads(payload) if payload else None
        except urllib.error.HTTPError as exc:
            text = ""
            try:
                text = exc.read().decode("utf-8", "replace")
            except Exception:
                pass
            try:
                msg = json.loads(text).get("error") or text
            except Exception:
                msg = text or exc.reason
            raise ApiError(exc.code, str(msg)[:400])
        except urllib.error.URLError as exc:
            raise ApiError(0, f"cannot reach {self.base}: {exc.reason}")

    def get(self, path, raw=False):
        return self._request("GET", path, raw=raw)

    def post(self, path, body=None, raw=False):
        return self._request("POST", path, body=body if body is not None else {}, raw=raw)



class Db:
    """Portable SQLite store for authorized audit runs.

    Artifacts stay on disk; this database records runs, normalized findings,
    scope events, and artifact hashes. It never receives passwords or JWTs.
    """

    SCHEMA = """
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      target TEXT NOT NULL,
      task_id TEXT,
      base_url TEXT,
      started_at TEXT,
      finished_at TEXT,
      status TEXT,
      stop_reason TEXT,
      minutes_limit REAL,
      authorized_by TEXT,
      task_json TEXT
    );
    CREATE TABLE IF NOT EXISTS findings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      source TEXT NOT NULL DEFAULT 'artex',
      rule_id TEXT,
      severity TEXT,
      title TEXT,
      file TEXT,
      line INTEGER,
      evidence TEXT,
      remediation TEXT,
      confidence TEXT,
      raw_json TEXT,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS scope_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      host TEXT,
      observed_at TEXT,
      action TEXT,
      detail TEXT
    );
    CREATE TABLE IF NOT EXISTS artifacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      kind TEXT,
      path TEXT,
      sha256 TEXT,
      bytes INTEGER,
      created_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_findings_run ON findings(run_id);
    CREATE INDEX IF NOT EXISTS idx_scope_run ON scope_events(run_id);
    CREATE INDEX IF NOT EXISTS idx_artifacts_run ON artifacts(run_id);
    """

    def __init__(self, path: str):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(self.path))
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA foreign_keys = ON")
        self.conn.execute("PRAGMA journal_mode = WAL")
        self.conn.executescript(self.SCHEMA)
        self.conn.commit()

    def start_run(self, meta: dict) -> int:
        cur = self.conn.execute(
            "INSERT INTO runs(target, task_id, base_url, started_at, status, minutes_limit, authorized_by) VALUES(?,?,?,?,?,?,?)",
            (meta.get("target"), str(meta.get("task_id")), meta.get("base_url"), meta.get("started_at"),
             "running", meta.get("minutes_limit"), meta.get("authorization")),
        )
        self.conn.commit()
        return int(cur.lastrowid)

    def finish_run(self, run_id: int, status: str, stop_reason: str, task_json=None):
        self.conn.execute(
            "UPDATE runs SET finished_at=?, status=?, stop_reason=?, task_json=? WHERE id=?",
            (iso_now(), status, stop_reason, json.dumps(task_json, ensure_ascii=False) if task_json else None, run_id),
        )
        self.conn.commit()

    def add_scope_event(self, run_id: int, host: str, action: str, detail: str = ""):
        self.conn.execute(
            "INSERT INTO scope_events(run_id, host, observed_at, action, detail) VALUES(?,?,?,?,?)",
            (run_id, host, iso_now(), action, detail[:1000]),
        )
        self.conn.commit()

    def add_artifact(self, run_id: int, kind: str, path: Path):
        try:
            data = path.read_bytes()
            digest = hashlib.sha256(data).hexdigest()
            self.conn.execute(
                "INSERT INTO artifacts(run_id, kind, path, sha256, bytes, created_at) VALUES(?,?,?,?,?,?)",
                (run_id, kind, str(path), digest, len(data), iso_now()),
            )
            self.conn.commit()
        except Exception:
            pass

    @staticmethod
    def _pick(obj, *keys):
        for key in keys:
            if isinstance(obj, dict) and obj.get(key) not in (None, ""):
                return obj[key]
        return None

    def add_findings(self, run_id: int, payload):
        items = payload
        if isinstance(payload, dict):
            items = payload.get("items") or payload.get("findings") or []
        if not isinstance(items, list):
            items = []
        count = 0
        for item in items:
            if not isinstance(item, dict):
                continue
            severity = str(self._pick(item, "severity", "risk", "level") or "info").lower()
            title = str(self._pick(item, "title", "name", "summary", "description") or "ARTEX finding")[:500]
            rule_id = str(self._pick(item, "rule_id", "finding_type", "category", "type", "id") or "")[:160]
            file = str(self._pick(item, "file", "path", "url", "asset", "host", "endpoint") or "")[:1000]
            line = self._pick(item, "line", "line_number")
            try:
                line = int(line) if line is not None else None
            except Exception:
                line = None
            evidence = self._pick(item, "evidence", "detail", "request", "response", "description")
            evidence = json.dumps(evidence, ensure_ascii=False)[:4000] if isinstance(evidence, (dict, list)) else str(evidence or "")[:4000]
            remediation = self._pick(item, "remediation", "recommendation", "fix", "solution")
            remediation = str(remediation or "")[:2000]
            confidence = str(self._pick(item, "confidence", "certainty") or "")[:40] or None
            self.conn.execute(
                "INSERT INTO findings(run_id, source, rule_id, severity, title, file, line, evidence, remediation, confidence, raw_json, created_at) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                (run_id, "artex", rule_id, severity, title, file, line, evidence, remediation, confidence,
                 json.dumps(item, ensure_ascii=False)[:20000], iso_now()),
            )
            count += 1
        self.conn.commit()
        return count

    def list_runs(self, limit: int = 20):
        rows = self.conn.execute(
            "SELECT r.id, r.target, r.task_id, r.status, r.stop_reason, r.started_at, r.finished_at, "
            "(SELECT COUNT(*) FROM findings f WHERE f.run_id=r.id) AS findings "
            "FROM runs r ORDER BY r.id DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(row) for row in rows]

    def show_run(self, run_id: int):
        run = self.conn.execute("SELECT * FROM runs WHERE id=?", (run_id,)).fetchone()
        if not run:
            return None
        out = dict(run)
        out["findings"] = [dict(r) for r in self.conn.execute("SELECT * FROM findings WHERE run_id=? ORDER BY id", (run_id,))]
        out["scope_events"] = [dict(r) for r in self.conn.execute("SELECT * FROM scope_events WHERE run_id=? ORDER BY id", (run_id,))]
        out["artifacts"] = [dict(r) for r in self.conn.execute("SELECT * FROM artifacts WHERE run_id=? ORDER BY id", (run_id,))]
        return out


def log(msg: str):
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}", flush=True)


def iso_now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def is_loopback(base: str) -> bool:
    host = urllib.parse.urlparse(base).hostname or ""
    return host in ("127.0.0.1", "localhost", "::1")


def require_authorization():
    if os.environ.get("AUTHORIZED") != AUTHORIZATION:
        raise SystemExit(
            "REFUSED: set AUTHORIZED=kohjt:physics-labs after reviewing scope.txt and ARTEX-RUNBOOK.md"
        )


def load_prompt(scope_dir: Path) -> str:
    prompt_path = scope_dir / "task-prompt.txt"
    if not prompt_path.is_file():
        raise SystemExit(f"task prompt not found: {prompt_path}")
    prompt = prompt_path.read_text(encoding="utf-8")
    if DEFAULT_TARGET not in prompt:
        raise SystemExit("task prompt does not contain the authorized target")
    return prompt


def allowed_hosts(args) -> set[str]:
    hosts = {urllib.parse.urlparse(DEFAULT_TARGET).hostname or ""}
    hosts.discard("")
    hosts.update(h.lower() for h in args.allow_host or [])
    return hosts


def traffic_hosts(api: Api) -> list[str]:
    data = api.get("/api/traffic/hosts")
    items = data.get("hosts", []) if isinstance(data, dict) else (data or [])
    out = []
    for item in items:
        if isinstance(item, str):
            out.append(item)
        elif isinstance(item, dict):
            for key in ("host", "Host", "name", "Name", "domain", "Domain"):
                if item.get(key):
                    out.append(str(item[key]))
                    break
    normalized = []
    for host in out:
        host = host.strip().lower()
        if not host:
            continue
        if "://" in host:
            host = urllib.parse.urlparse(host).hostname or host
        else:
            host = host.split(":")[0]
        if host not in normalized:
            normalized.append(host)
    return normalized


def authenticate(api: Api, password: str, setup_token: str):
    status = api.get("/api/auth/status")
    initialized = bool(status and status.get("initialized"))
    if not initialized:
        if not setup_token:
            raise SystemExit(
                "ARTEX admin password is not initialized. Run `docker compose logs artex | grep -F '[auth]'` "
                "and set ARTEX_SETUP_TOKEN, or set ARTEX_ADMIN_PASSWORD/ARTEX_SETUP_TOKEN in the isolated .env."
            )
        log("initializing ARTEX admin password with setup token")
        data = api.post("/api/auth/init", {"password": password, "setup_token": setup_token})
    else:
        log("logging in to ARTEX")
        data = api.post("/api/auth/login", {"username": "ARTEX", "password": password})
    token = (data or {}).get("token")
    if not token:
        raise SystemExit("ARTEX did not return a session token")
    api.token = token


def check_llm(api: Api):
    llm = api.get("/api/llm")
    if not llm or not llm.get("configured"):
        raise SystemExit(
            "no LLM configured in ARTEX. Set ANTHROPIC_API_KEY or OPENAI_API_KEY in the isolated .env "
            "(or configure it in the UI) before starting the task."
        )
    if not llm.get("key_set"):
        raise SystemExit("ARTEX reports configured=true but key_set=false; set a dedicated LLM key")


def create_task(api: Api, prompt: str, args):
    payload = {
        "name": "physics-labs-authorized-" + datetime.now().strftime("%Y%m%d-%H%M%S"),
        "description": "Authorized defensive review of " + DEFAULT_TARGET,
        "goal": prompt,
        "timeout_seconds": max(60, int(args.minutes * 60)),
        "coverage_enabled": False,
        "seed_first_intent": bool(args.seed_first),
    }
    task = api.post("/api/tasks", payload)
    if not task or not task.get("id"):
        raise SystemExit("ARTEX did not return a task id")
    return task


def pause(api: Api, task_id: str):
    try:
        api.post(f"/api/tasks/{task_id}/control", {"action": "pause"})
        log(f"paused task {task_id}")
    except Exception as exc:
        log(f"WARN: could not pause task {task_id}: {exc}")


def save(path: Path, text: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def export_evidence(api: Api, task_id: str, out_dir: Path, run_meta: dict, db=None, db_run_id=None):
    out_dir.mkdir(parents=True, exist_ok=True)
    task = None
    try:
        task = api.get(f"/api/tasks/{task_id}")
        save(out_dir / "task.json", json.dumps(task, ensure_ascii=False, indent=2))
    except Exception as exc:
        log(f"WARN: task export failed: {exc}")

    try:
        report = api.get(f"/api/report?task={urllib.parse.quote(task_id)}", raw=True)
        save(out_dir / "report.md", report)
    except Exception as exc:
        log(f"WARN: report export failed: {exc}")

    findings = None
    try:
        findings = api.get(f"/api/exploration/findings?task={urllib.parse.quote(task_id)}")
        save(out_dir / "findings.json", json.dumps(findings, ensure_ascii=False, indent=2))
    except Exception as exc:
        log(f"WARN: findings export failed: {exc}")

    try:
        audit = api.get(f"/api/audit?task={urllib.parse.quote(task_id)}")
        save(out_dir / "guard-audit.json", json.dumps(audit, ensure_ascii=False, indent=2))
    except Exception as exc:
        log(f"WARN: guard audit export failed: {exc}")

    try:
        hosts = api.get("/api/traffic/hosts")
        save(out_dir / "traffic-hosts.json", json.dumps(hosts, ensure_ascii=False, indent=2))
    except Exception as exc:
        log(f"WARN: traffic export failed: {exc}")

    if task:
        run_meta["task"] = {
            "id": task.get("id"),
            "status": task.get("status"),
            "findings": task.get("findings"),
            "tokens": task.get("tokens"),
            "goals_total": task.get("goals_total"),
            "goals_met": task.get("goals_met"),
        }
    run_meta["db_run_id"] = db_run_id
    save(out_dir / "run.json", json.dumps(run_meta, ensure_ascii=False, indent=2))
    if db and db_run_id is not None:
        try:
            if findings is not None:
                db.add_findings(db_run_id, findings)
            for filename, kind in [
                ("report.md", "report"), ("findings.json", "findings"),
                ("guard-audit.json", "guard-audit"), ("traffic-hosts.json", "traffic-hosts"),
                ("task.json", "task"), ("run.json", "run"),
            ]:
                path = out_dir / filename
                if path.exists():
                    db.add_artifact(db_run_id, kind, path)
            log(f"database row run_id={db_run_id} updated: {db.path}")
        except Exception as exc:
            log(f"WARN: database write failed: {exc}")
    log(f"evidence saved: {out_dir}")


def monitor(api: Api, task_id: str, args, allow: set[str], out_dir: Path, db=None, db_run_id=None):
    started = time.time()
    deadline = started + max(60, args.minutes * 60)
    last_hosts_check = 0.0
    last_status = None
    stop_reason = "timeout"
    exit_code = 4
    run_meta = {
        "target": DEFAULT_TARGET,
        "task_id": task_id,
        "started_at": iso_now(),
        "authorization": AUTHORIZATION,
        "base_url": args.base_url,
        "minutes_limit": args.minutes,
        "allowed_hosts": sorted(allow),
    }

    try:
        while True:
            if time.time() > deadline:
                log("time limit reached; pausing task")
                pause(api, task_id)
                stop_reason = "timeout"
                exit_code = 4
                break

            try:
                task = api.get(f"/api/tasks/{task_id}")
            except Exception as exc:
                log(f"WARN: task status failed: {exc}")
                time.sleep(args.interval)
                continue

            status = (task or {}).get("status", "unknown")
            findings = (task or {}).get("findings") or {}
            if status != last_status:
                log(f"task {task_id} status={status} findings={findings}")
                last_status = status
            if status in TERMINAL:
                if not args.no_traffic_guard:
                    try:
                        bad = [h for h in traffic_hosts(api) if h not in allow]
                        if bad:
                            log(f"SCOPE VIOLATION (final check): unexpected traffic hosts: {bad}")
                            if db and db_run_id is not None:
                                for host in bad:
                                    db.add_scope_event(db_run_id, host, "detected", "final traffic check")
                            stop_reason = "scope"
                            exit_code = 3
                            break
                    except Exception as exc:
                        log(f"WARN: final traffic check unavailable: {exc}")
                stop_reason = status
                exit_code = 0 if status == "done" else 2
                break
            if status == "paused":
                log("task is paused (manual or guard); stopping monitor")
                stop_reason = "paused"
                exit_code = 5
                break

            if not args.no_traffic_guard and time.time() - last_hosts_check >= max(5, args.interval * 2):
                last_hosts_check = time.time()
                try:
                    hosts = traffic_hosts(api)
                    bad = [h for h in hosts if h not in allow]
                    if bad:
                        log(f"SCOPE VIOLATION: unexpected traffic hosts: {bad}")
                        pause(api, task_id)
                        if db and db_run_id is not None:
                            for host in bad:
                                db.add_scope_event(db_run_id, host, "pause", "unexpected traffic host")
                        stop_reason = "scope"
                        exit_code = 3
                        break
                except Exception as exc:
                    log(f"WARN: traffic guard unavailable: {exc}")

            time.sleep(args.interval)
    except KeyboardInterrupt:
        log("interrupted; pausing task")
        pause(api, task_id)
        stop_reason = "user"
        exit_code = 130

    run_meta.update({
        "finished_at": iso_now(),
        "duration_seconds": round(time.time() - started, 1),
        "stop_reason": stop_reason,
    })
    export_evidence(api, task_id, out_dir, run_meta, db, db_run_id)
    if db and db_run_id is not None:
        try:
            db.finish_run(db_run_id, run_meta.get("task", {}).get("status") or stop_reason, stop_reason, run_meta.get("task"))
        except Exception as exc:
            log(f"WARN: database finish failed: {exc}")
    return exit_code


def main():
    parser = argparse.ArgumentParser(description="Authorized ARTEX task automation for physics-labs")
    parser.add_argument("--base-url", default=os.environ.get("ARTEX_BASE_URL", DEFAULT_BASE))
    parser.add_argument("--minutes", type=float, default=20.0, help="hard time limit (default 20)")
    parser.add_argument("--interval", type=float, default=5.0, help="polling seconds (default 5)")
    parser.add_argument("--out", default="security-audit/artex/reports", help="evidence directory")
    parser.add_argument("--task-id", default="", help="monitor/export an existing task instead of creating one")
    parser.add_argument("--allow-host", action="append", default=[], help="extra allowed traffic host (repeatable)")
    parser.add_argument("--no-traffic-guard", action="store_true", help="disable unexpected-host pause (not recommended)")
    parser.add_argument("--seed-first", action="store_true", help="start a seed intent immediately (faster, less planning)")
    parser.add_argument("--dry-run", action="store_true", help="validate configuration and print the plan only")
    parser.add_argument("--db", default="security-audit/artex/audit.sqlite3", help="SQLite result database")
    parser.add_argument("--no-db", action="store_true", help="do not write the SQLite database")
    parser.add_argument("--list-runs", action="store_true", help="list recent database runs and exit")
    parser.add_argument("--show-run", type=int, default=None, help="print one database run and exit")
    parser.add_argument("--allow-remote", action="store_true", help="allow a non-loopback ARTEX base URL (not recommended)")
    args = parser.parse_args()

    if args.list_runs or args.show_run is not None:
        try:
            db = Db(args.db)
        except Exception as exc:
            raise SystemExit(f"cannot open database {args.db}: {exc}")
        if args.list_runs:
            print(json.dumps(db.list_runs(50), ensure_ascii=False, indent=2))
            return 0
        run = db.show_run(args.show_run)
        if not run:
            raise SystemExit(f"run {args.show_run} not found")
        print(json.dumps(run, ensure_ascii=False, indent=2))
        return 0

    require_authorization()
    if not is_loopback(args.base_url) and not args.allow_remote:
        raise SystemExit("REFUSED: ARTEX base URL must be loopback (127.0.0.1/localhost). Use --allow-remote only if you know why.")
    if args.minutes <= 0:
        raise SystemExit("--minutes must be > 0")

    scope_dir = Path(__file__).resolve().parent
    prompt = load_prompt(scope_dir)
    allow = allowed_hosts(args)

    password = os.environ.get("ARTEX_ADMIN_PASSWORD", "")
    setup_token = os.environ.get("ARTEX_SETUP_TOKEN", "")
    if not password and not args.dry_run:
        if sys.stdin.isatty():
            password = getpass.getpass("ARTEX admin password: ")
        else:
            raise SystemExit("set ARTEX_ADMIN_PASSWORD (or run interactively)")

    log(f"target: {DEFAULT_TARGET}")
    log(f"ARTEX API: {args.base_url}")
    log(f"allowed traffic hosts: {sorted(allow)}")
    log(f"time limit: {args.minutes} min; evidence: {args.out}")
    if args.dry_run:
        log("dry-run: no network calls, no task created")
        return 0

    api = Api(args.base_url)
    try:
        health = api.get("/api/health")
        log(f"ARTEX health: {health.get('version') if isinstance(health, dict) else 'ok'}")
    except Exception as exc:
        raise SystemExit(f"ARTEX is not reachable at {args.base_url}: {exc}\nStart it with run-isolated.sh and use an SSH tunnel.")

    authenticate(api, password, setup_token)
    check_llm(api)

    task_id = args.task_id.strip()
    if task_id:
        log(f"monitoring existing task {task_id}")
    else:
        task = create_task(api, prompt, args)
        task_id = str(task["id"])
        log(f"created task {task_id} ({task.get('status')}); scope guard active")

    db = None
    db_run_id = None
    if not args.no_db:
        try:
            db = Db(args.db)
            db_run_id = db.start_run({
                "target": DEFAULT_TARGET, "task_id": task_id, "base_url": args.base_url,
                "started_at": iso_now(), "minutes_limit": args.minutes, "authorization": AUTHORIZATION,
            })
            log(f"database: {args.db} (run_id={db_run_id})")
        except Exception as exc:
            log(f"WARN: database disabled for this run: {exc}")
            db = None
            db_run_id = None

    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    out_dir = Path(args.out) / f"task-{task_id}-{timestamp}"
    return monitor(api, task_id, args, allow, out_dir, db, db_run_id)


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except ApiError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise SystemExit(1)
