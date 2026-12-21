#!/usr/bin/env bash
# Launch the authorized ARTEX instance in an isolated, loopback-only shape.
# This script does NOT create or start a pentest task; it only starts the UI/DB.
set -euo pipefail

SCOPE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="https://kohjt.github.io/physics-labs/"
ACTION="${1:-up}"

fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

if [[ "${AUTHORIZED:-}" != "kohjt:physics-labs" ]]; then
  fail "set AUTHORIZED=kohjt:physics-labs after reviewing scope.txt and the runbook"
fi
if ! command -v docker >/dev/null 2>&1; then
  fail "docker is not installed; use a dedicated isolated VM and install Docker there"
fi
if ! docker compose version >/dev/null 2>&1; then
  fail "docker compose v2 is required"
fi

ARTEX_DIR="${ARTEX_DIR:-$HOME/artex-global}"
[[ -d "$ARTEX_DIR" ]] || fail "ARTEX_DIR not found: $ARTEX_DIR"
cd "$ARTEX_DIR"
[[ -f .env ]] || fail ".env missing; copy .env.example and set POSTGRES_PASSWORD + LLM key"
grep -Eq '^POSTGRES_PASSWORD=.{12,}' .env || fail "set a strong POSTGRES_PASSWORD in .env"
grep -Eq '^ARTEX_BIND=127\.0\.0\.1' .env || fail "set ARTEX_BIND=127.0.0.1 in .env"
if ! grep -Eq '^(ANTHROPIC_API_KEY|OPENAI_API_KEY)=.+' .env; then
  fail "set a dedicated LLM API key in .env (or configure it in the UI after start)"
fi
if [[ -z "${ARTEX_TAG:-}" || "${ARTEX_TAG}" == "latest" ]]; then
  fail "pin a reviewed release: export ARTEX_TAG=vX.Y.Z (do not use latest)"
fi
grep -Eq "^ARTEX_TAG=${ARTEX_TAG//./\\.}$" .env 2>/dev/null || printf 'WARN: .env does not pin ARTEX_TAG=%s; compose uses the exported value\n' "$ARTEX_TAG"

COMPOSE=(docker compose -f docker-compose.yml -f "$SCOPE_DIR/compose.override.yml")

case "$ACTION" in
  up)
    "${COMPOSE[@]}" up -d
    "${COMPOSE[@]}" ps
    printf '\nUI (loopback only): http://127.0.0.1:8787\n'
    printf 'SSH tunnel: ssh -L 8787:127.0.0.1:8787 <isolated-vm>\n'
    printf 'Setup token: docker compose logs artex | grep -F "[auth]"\n'
    printf 'Scope: %s\n' "$TARGET"
    printf 'Task prompt: %s\n' "$SCOPE_DIR/task-prompt.txt"
    printf 'This launcher did not start any scan task.\n'
    ;;
  down)
    "${COMPOSE[@]}" down
    ;;
  down-v)
    printf 'This deletes the ARTEX database volume. Type DELETE to continue: '
    read -r answer
    [[ "$answer" == "DELETE" ]] || fail "aborted"
    "${COMPOSE[@]}" down -v
    ;;
  *)
    fail "usage: AUTHORIZED=kohjt:physics-labs ARTEX_DIR=... ARTEX_TAG=vX.Y.Z $0 [up|down|down-v]"
    ;;
esac
