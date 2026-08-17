#!/usr/bin/env bash
# Refresh every dependency the repository needs. Safe to re-run.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

cd "$REPO_ROOT"

sync_python_env
sync_node_env

python_env_is_usable || die "the python environment is still not importable"
node_env_is_usable || die "web dependencies are missing after install"

log "install complete: $("$VENV_PY" -V), node $(node -v), pnpm $(pnpm -v)"
