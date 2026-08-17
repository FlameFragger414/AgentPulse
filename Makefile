.DEFAULT_GOAL := help
.PHONY: help install start check lint test build dev-api dev-web smoke clean

PY := .venv/bin/python

help: ## Show the available targets
	@grep -hE '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) \
		| awk -F':.*?## ' '{printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

install: ## Install python and node dependencies
	@./scripts/install.sh

start: ## Create the database and seed demo agents
	@./scripts/start.sh

dev-api: ## Run the FastAPI backend with autoreload
	@./scripts/dev-api.sh

dev-web: ## Run the Vite dashboard
	@./scripts/dev-web.sh

check: ## Run every lint, type-check and test
	@./scripts/check.sh

lint: ## Lint both applications
	@cd apps/api && ../../$(PY) -m ruff check . && ../../$(PY) -m ruff format --check .
	@pnpm --filter @agentpulse/web lint

test: ## Run the backend and frontend test suites
	@cd apps/api && ../../$(PY) -m pytest
	@pnpm --filter @agentpulse/web test

build: ## Type-check and build the dashboard bundle
	@pnpm --filter @agentpulse/web build

smoke: ## Exercise the running stack end to end
	@./scripts/smoke.sh

clean: ## Remove build output and local runtime state
	@rm -rf var apps/web/dist apps/api/.pytest_cache apps/api/.ruff_cache
	@find . -name __pycache__ -type d -prune -exec rm -rf {} +
