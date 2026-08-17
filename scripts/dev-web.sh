#!/usr/bin/env bash
# Vite dev server for the dashboard; /api is proxied to the backend.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

cd "$REPO_ROOT"

node_env_is_usable || sync_node_env

export AGENTPULSE_API_URL="${AGENTPULSE_API_URL:-http://127.0.0.1:$API_PORT}"

log "starting the dashboard on http://localhost:$WEB_PORT"
exec pnpm --filter @agentpulse/web dev --port "$WEB_PORT"
