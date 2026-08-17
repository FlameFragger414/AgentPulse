#!/usr/bin/env bash
# Shared helpers for the AgentPulse setup scripts.
# shellcheck shell=bash

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV_DIR="$REPO_ROOT/.venv"
VENV_PY="$VENV_DIR/bin/python"
UV_VERSION="0.12.5"

export PATH="$HOME/.local/bin:$PATH"
# Keep the Python environment beside node_modules at the repository root so
# both toolchains move with the checkout.
export UV_PROJECT_ENVIRONMENT="$VENV_DIR"

API_PORT="${AGENTPULSE_API_PORT:-8000}"
WEB_PORT="${AGENTPULSE_WEB_PORT:-5173}"

log() { printf '\033[1;36m[agentpulse]\033[0m %s\n' "$*"; }
die() { printf '\033[1;31m[agentpulse]\033[0m %s\n' "$*" >&2; exit 1; }

ensure_uv() {
  if command -v uv >/dev/null 2>&1; then
    return
  fi
  # This image's python3 ships without ensurepip, so uv (a self-contained
  # binary) is what creates and populates the virtualenv.
  log "installing uv $UV_VERSION"
  python3 -m pip install --user --quiet --disable-pip-version-check "uv==$UV_VERSION"
  command -v uv >/dev/null 2>&1 || die "uv installed but not on PATH"
}

python_env_is_usable() {
  [[ -x "$VENV_PY" ]] && "$VENV_PY" -c 'import agentpulse_api' >/dev/null 2>&1
}

sync_python_env() {
  ensure_uv
  # A virtualenv carries absolute paths; drop it if the checkout moved.
  if [[ -e "$VENV_DIR" && ! -x "$VENV_PY" ]]; then
    log "removing unusable virtualenv"
    rm -rf "$VENV_DIR"
  fi
  log "syncing python dependencies"
  (cd "$REPO_ROOT/apps/api" && uv sync --extra dev --frozen)
}

sync_node_env() {
  command -v pnpm >/dev/null 2>&1 || die "pnpm is required but was not found on PATH"
  log "syncing node dependencies"
  if [[ -f "$REPO_ROOT/pnpm-lock.yaml" ]]; then
    (cd "$REPO_ROOT" && pnpm install --frozen-lockfile)
  else
    (cd "$REPO_ROOT" && pnpm install)
  fi
}

node_env_is_usable() {
  [[ -d "$REPO_ROOT/apps/web/node_modules/vite" ]]
}

wait_for_http() {
  local url="$1" attempts="${2:-60}"
  for _ in $(seq "$attempts"); do
    if curl -sf -o /dev/null "$url"; then
      return 0
    fi
    sleep 1
  done
  return 1
}
