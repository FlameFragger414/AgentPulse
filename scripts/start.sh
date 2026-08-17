#!/usr/bin/env bash
# Per-boot reconciliation: repair dependencies if the machine changed, then
# make sure the database exists before the dev servers come up.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

cd "$REPO_ROOT"

python_env_is_usable || { log "python environment needs repair"; sync_python_env; }
node_env_is_usable || { log "node environment needs repair"; sync_node_env; }

mkdir -p "$REPO_ROOT/var"
"$VENV_PY" -m agentpulse_api.bootstrap

log "ready: api on :$API_PORT, dashboard on :$WEB_PORT (started in their own terminals)"
