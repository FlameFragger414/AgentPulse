from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from agentpulse_api import bootstrap


@pytest.fixture
def seeded(monkeypatch: pytest.MonkeyPatch, session_factory: sessionmaker[Session]) -> int:
    monkeypatch.setattr(bootstrap, "SessionLocal", session_factory)
    return bootstrap.seed_demo_data()


def test_seeding_populates_demo_agents(seeded: int) -> None:
    assert seeded == len(bootstrap.DEMO_AGENTS)


def test_seeding_is_skipped_when_data_exists(seeded: int) -> None:
    assert seeded > 0
    assert bootstrap.seed_demo_data() == 0


def test_demo_data_covers_several_health_states(seeded: int, client: TestClient) -> None:
    states = {agent["name"]: agent["state"] for agent in client.get("/api/agents").json()}
    assert states == {
        "ingest-worker": "healthy",
        "nightly-summariser": "degraded",
        "payments-router": "critical",
        "legacy-crawler": "offline",
    }
