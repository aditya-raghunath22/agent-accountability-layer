#!/usr/bin/env bash
# One-command demo: control plane (embedded Postgres + Next.js) and the customer-side collector.
#
#   ./demo.sh            start everything, ship evidence, keep the control plane running
#   ./demo.sh collect    re-run the collector against a running control plane (idempotent)
#   ./demo.sh reset      wipe evidence, reviews and mandate edits (control plane must be running)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
CP="$ROOT/apps/control-plane"
COL="$ROOT/collector"
URL="${AAL_URL:-http://localhost:3000}"

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null
command -v node >/dev/null || { echo "Node.js not found. Install it with nvm: nvm install --lts"; exit 1; }
command -v python3 >/dev/null || { echo "python3 not found"; exit 1; }

collect() {
  cd "$COL"
  if [ ! -d sample_sources ]; then
    echo "→ Generating simulated customer source exports (seed 42)"
    python3 -m aal_collector simulate --out sample_sources
  fi
  echo "→ Running the customer-side collector"
  # Fresh outbox each time: ingestion is idempotent by event ID, so re-shipping is safe (duplicates are counted, not stored)
  rm -rf .spool
  python3 -m aal_collector run --config config/collector.demo.json
}

wait_for_cp() {
  printf "→ Waiting for the control plane at %s " "$URL"
  for _ in $(seq 1 120); do
    if curl -sf "$URL/api/health" >/dev/null 2>&1; then echo "ok"; return 0; fi
    printf "."; sleep 1
  done
  echo; echo "Control plane did not become healthy"; exit 1
}

case "${1:-up}" in
  collect)
    wait_for_cp
    collect
    ;;
  reset)
    (cd "$CP" && npm run --silent db:reset)
    rm -rf "$COL/.spool"
    echo "Reset done. Run ./demo.sh collect to ship evidence again."
    ;;
  up)
    [ -d "$CP/node_modules" ] || (cd "$CP" && npm install)
    echo "→ Starting control plane (embedded Postgres + Next.js)"
    (cd "$CP" && npm run --silent stack) &
    STACK_PID=$!
    trap 'kill $STACK_PID 2>/dev/null || true; wait $STACK_PID 2>/dev/null || true' INT TERM EXIT
    wait_for_cp
    collect
    echo
    echo "✓ Demo ready: $URL   (Ctrl-C to stop)"
    wait $STACK_PID
    ;;
  *)
    echo "usage: $0 [up|collect|reset]"; exit 2
    ;;
esac
