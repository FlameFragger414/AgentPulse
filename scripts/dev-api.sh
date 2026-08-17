#!/usr/bin/env bash
# FastAPI backend with autoreload.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

cd "$REPO_ROOT"

python_env_is_usable || sync_python_env
mkdir -p "$REPO_ROOT/var"

log "starting the API on http://localhost:$API_PORT (docs at /docs)"
exec "$VENV_PY" -m uvicorn agentpulse_api.main:app \
  --host 0.0.0.0 \
  --port "$API_PORT" \
  --reload \
  --reload-dir "$REPO_ROOT/apps/api/agentpulse_api"
