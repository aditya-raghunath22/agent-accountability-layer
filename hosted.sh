#!/usr/bin/env bash
# Hosted demo on Vercel (project theta-layer/agent-accountability-demo) + Neon Postgres (fra1).
#
#   ./hosted.sh info              print the URL and shared login
#   ./hosted.sh deploy            migrate the Neon database, then deploy the control plane to production
#   ./hosted.sh load              ship the demo evidence from this laptop to the hosted app (idempotent)
#   ./hosted.sh rotate-password   set a new shared password and redeploy
#
# Secrets live in apps/control-plane/.vercel/aal-secrets.env (git-ignored, never uploaded).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
CP="$ROOT/apps/control-plane"
COL="$ROOT/collector"
SECRETS="$CP/.vercel/aal-secrets.env"
PULLED="$CP/.vercel/.env.production.pulled"
SCOPE="theta-layer"
URL="https://agent-accountability-demo.vercel.app"

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null
command -v vercel >/dev/null || { echo "Vercel CLI not found: npm install -g vercel"; exit 1; }
[ -f "$SECRETS" ] || { echo "Missing $SECRETS"; exit 1; }
set -a; . "$SECRETS"; set +a

pull_env() {
  (cd "$CP" && umask 077 && vercel env pull "$PULLED" --environment production --yes --scope "$SCOPE" >/dev/null)
}

case "${1:-info}" in
  info)
    echo "URL:      $URL"
    echo "Username: $AAL_BASIC_AUTH_USER"
    echo "Password: $AAL_BASIC_AUTH_PASSWORD"
    ;;
  deploy)
    pull_env
    echo "→ Migrating Neon (direct connection)"
    # Only the database URL comes from the pulled file: Vercel returns sensitive values as "[SENSITIVE]"
    DB_URL=$(grep '^DATABASE_URL_UNPOOLED=' "$PULLED" | cut -d= -f2- | tr -d '"')
    (cd "$CP" && DATABASE_URL="$DB_URL" npx tsx scripts/migrate.ts)
    echo "→ Deploying to production"
    (cd "$CP" && vercel deploy --prod --yes --scope "$SCOPE" >/dev/null)
    curl -sf "$URL/api/health" && echo && echo "✓ Deployed: $URL"
    ;;
  load)
    echo "→ Shipping demo evidence to $URL"
    cd "$COL"
    [ -d sample_sources ] || python3 -m aal_collector simulate --out sample_sources
    rm -f .spool/hosted.db
    AAL_COLLECTOR_TOKEN="$AAL_COLLECTOR_TOKEN" python3 -m aal_collector run --config config/collector.hosted.json
    ;;
  rotate-password)
    NEW=$(python3 -c 'import secrets; print("-".join(secrets.token_hex(3) for _ in range(3)))')
    (cd "$CP" && printf '%s' "$NEW" | vercel env add AAL_BASIC_AUTH_PASSWORD production --force --scope "$SCOPE" >/dev/null)
    python3 - "$SECRETS" "$NEW" <<'EOF'
import sys, re
path, new = sys.argv[1], sys.argv[2]
s = open(path).read()
open(path, "w").write(re.sub(r"^AAL_BASIC_AUTH_PASSWORD=.*$", "AAL_BASIC_AUTH_PASSWORD=" + new, s, flags=re.M))
EOF
    (cd "$CP" && vercel deploy --prod --yes --scope "$SCOPE" >/dev/null)
    echo "✓ New password active: $NEW"
    ;;
  *)
    echo "usage: $0 [info|deploy|load|rotate-password]"; exit 2
    ;;
esac
