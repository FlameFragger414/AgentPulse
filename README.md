# AgentPulse

Heartbeat monitoring for autonomous agents. Agents register themselves, post
periodic pulses, and AgentPulse turns that stream into a health state you can
watch on a dashboard.

- `apps/api` — FastAPI + SQLAlchemy service backed by SQLite
- `apps/web` — React + Vite dashboard

## Requirements

Node 22.12+ with pnpm, and Python 3.11+. `make install` bootstraps everything
else, including [uv](https://docs.astral.sh/uv/), which manages the Python
virtualenv at `.venv/`.

## Getting started

```bash
make install   # python + node dependencies
make start     # create ./var/agentpulse.db and seed demo agents
make dev-api   # http://localhost:8000  (leave running)
make dev-web   # http://localhost:5173  (leave running, in another shell)
```

Open <http://localhost:5173>. The dashboard proxies `/api` to the backend, so
the web port is the only one you need in a browser.

## Everyday commands

| Command | What it does |
| --- | --- |
| `make check` | ruff, pytest, eslint, tsc and vitest — everything CI would run |
| `make lint` | ruff + eslint only |
| `make test` | pytest + vitest only |
| `make build` | type-check and build the dashboard bundle |
| `make smoke` | end-to-end check against the running stack |
| `make clean` | drop build output and local runtime state |

## How health is scored

Each agent declares a `heartbeat_interval_seconds`. Given the most recent
pulse, `apps/api/agentpulse_api/health.py` resolves one of five states:

| State | When |
| --- | --- |
| `healthy` | last pulse was `ok` and arrived within 2 intervals |
| `degraded` | last pulse was `warn`, or an `ok` pulse arrived late |
| `critical` | last pulse reported `error` |
| `offline` | nothing heard for more than 4 intervals |
| `unknown` | the agent has never pulsed |

## API

Interactive docs live at <http://localhost:8000/docs>. The core loop:

```bash
# register an agent
curl -X POST localhost:8000/api/agents \
  -H 'Content-Type: application/json' \
  -d '{"name":"retrieval-worker","kind":"worker","heartbeat_interval_seconds":30}'

# send it a pulse (returns the agent with its recalculated health)
curl -X POST localhost:8000/api/agents/1/pulses \
  -H 'Content-Type: application/json' \
  -d '{"status":"ok","latency_ms":18.4,"message":"batch 8813 committed"}'

# fleet summary
curl localhost:8000/api/overview
```

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Liveness probe |
| `GET` | `/api/agents` | List agents with their current health |
| `POST` | `/api/agents` | Register an agent |
| `GET` | `/api/agents/{id}` | Fetch one agent |
| `DELETE` | `/api/agents/{id}` | Remove an agent and its pulses |
| `POST` | `/api/agents/{id}/pulses` | Record a pulse |
| `GET` | `/api/agents/{id}/pulses` | Recent pulses, newest first |
| `GET` | `/api/overview` | Fleet counts per health state |

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `AGENTPULSE_DATABASE_URL` | `sqlite:///./var/agentpulse.db` | SQLAlchemy database URL |
| `AGENTPULSE_API_PORT` | `8000` | Port the backend binds |
| `AGENTPULSE_WEB_PORT` | `5173` | Port the dashboard binds |
| `AGENTPULSE_API_URL` | `http://127.0.0.1:8000` | Proxy target used by the Vite dev server |

## Cloud Agents

`.cursor/environment.json` wires the same scripts into Cursor Cloud Agents:
`scripts/install.sh` installs dependencies, `scripts/start.sh` prepares the
database, and the `api` and `web` terminals run the two dev servers.
