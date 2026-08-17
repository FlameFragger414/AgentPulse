#!/usr/bin/env bash
# Every static check and test suite the repository has.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

cd "$REPO_ROOT"

log "ruff (lint)"
(cd apps/api && "$VENV_PY" -m ruff check .)

log "ruff (format)"
(cd apps/api && "$VENV_PY" -m ruff format --check .)

log "pytest"
(cd apps/api && "$VENV_PY" -m pytest)

log "eslint"
pnpm --filter @agentpulse/web lint

log "tsc"
pnpm --filter @agentpulse/web typecheck

log "vitest"
pnpm --filter @agentpulse/web test

log "all checks passed"
