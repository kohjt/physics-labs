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
import json
import os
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


def export_evidence(api: Api, task_id: str, out_dir: Path, run_meta: dict):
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
    save(out_dir / "run.json", json.dumps(run_meta, ensure_ascii=False, indent=2))
    log(f"evidence saved: {out_dir}")


def monitor(api: Api, task_id: str, args, allow: set[str], out_dir: Path):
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
    export_evidence(api, task_id, out_dir, run_meta)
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
    parser.add_argument("--allow-remote", action="store_true", help="allow a non-loopback ARTEX base URL (not recommended)")
    args = parser.parse_args()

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

    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    out_dir = Path(args.out) / f"task-{task_id}-{timestamp}"
    return monitor(api, task_id, args, allow, out_dir)


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except ApiError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise SystemExit(1)
