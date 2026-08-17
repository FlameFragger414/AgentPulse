"""Create the schema and, on a fresh database, add a few demo agents.

Run on every boot by `scripts/start.sh`; safe to run repeatedly.
"""

from __future__ import annotations

import argparse
from datetime import timedelta

from sqlalchemy import func, select

from .database import SessionLocal, database_url, init_db
from .models import Agent, Pulse
from .timeutil import utcnow

# One agent per health state. The heartbeat intervals are generous on purpose:
# health decays with time, so short intervals would leave the whole demo fleet
# looking offline minutes after seeding.
DEMO_AGENTS: list[dict] = [
    {
        "name": "ingest-worker",
        "kind": "worker",
        "heartbeat_interval_seconds": 300,
        "pulses": [(12, "ok", 42.0, "batch 8813 committed"), (312, "ok", 51.5, None)],
    },
    {
        "name": "nightly-summariser",
        "kind": "scheduler",
        "heartbeat_interval_seconds": 900,
        "pulses": [(240, "warn", 812.0, "retrying upstream call"), (1_140, "ok", 233.0, None)],
    },
    {
        "name": "payments-router",
        "kind": "router",
        "heartbeat_interval_seconds": 600,
        "pulses": [(30, "error", 1_450.0, "upstream returned 503"), (630, "ok", 210.0, None)],
    },
    {
        "name": "legacy-crawler",
        "kind": "worker",
        "heartbeat_interval_seconds": 30,
        "pulses": [(1_800, "ok", 120.0, "shutting down for maintenance")],
    },
]


def seed_demo_data() -> int:
    """Insert demo agents when none exist. Returns the number of agents created."""
    now = utcnow()
    created = 0
    with SessionLocal() as session:
        if session.scalar(select(func.count(Agent.id))):
            return 0
        for spec in DEMO_AGENTS:
            pulses = spec["pulses"]
            agent = Agent(
                name=spec["name"],
                kind=spec["kind"],
                heartbeat_interval_seconds=spec["heartbeat_interval_seconds"],
                created_at=now - timedelta(days=2),
            )
            agent.pulses = [
                Pulse(
                    status=status,
                    latency_ms=latency,
                    message=message,
                    created_at=now - timedelta(seconds=age),
                )
                for age, status, latency, message in pulses
            ]
            session.add(agent)
            created += 1
        session.commit()
    return created


def main() -> None:
    parser = argparse.ArgumentParser(description="Initialise the AgentPulse database")
    parser.add_argument(
        "--no-seed", action="store_true", help="create tables but skip the demo agents"
    )
    args = parser.parse_args()

    init_db()
    print(f"schema ready at {database_url()}")
    if args.no_seed:
        return
    created = seed_demo_data()
    print(f"seeded {created} demo agent(s)" if created else "existing data kept, no seeding needed")


if __name__ == "__main__":
    main()
