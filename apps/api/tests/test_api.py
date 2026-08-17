from __future__ import annotations

from fastapi.testclient import TestClient


def register(client: TestClient, name: str = "ingest-worker", **kwargs) -> dict:
    response = client.post("/api/agents", json={"name": name, **kwargs})
    assert response.status_code == 201, response.text
    return response.json()


def test_healthcheck(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_registering_an_agent_starts_in_unknown_state(client: TestClient) -> None:
    agent = register(client, kind="worker", heartbeat_interval_seconds=15)
    assert agent["state"] == "unknown"
    assert agent["pulse_count"] == 0
    assert agent["last_pulse"] is None
    assert agent["created_at"].endswith("Z") or "+00:00" in agent["created_at"]


def test_duplicate_names_are_rejected(client: TestClient) -> None:
    register(client)
    conflict = client.post("/api/agents", json={"name": "ingest-worker"})
    assert conflict.status_code == 409


def test_pulse_moves_agent_to_healthy_and_shows_up_in_history(client: TestClient) -> None:
    agent = register(client)

    pulsed = client.post(
        f"/api/agents/{agent['id']}/pulses",
        json={"status": "ok", "latency_ms": 12.5, "message": "batch 1 done"},
    )
    assert pulsed.status_code == 201
    body = pulsed.json()
    assert body["state"] == "healthy"
    assert body["pulse_count"] == 1
    assert body["last_pulse"]["message"] == "batch 1 done"

    history = client.get(f"/api/agents/{agent['id']}/pulses").json()
    assert [pulse["status"] for pulse in history] == ["ok"]


def test_error_pulse_marks_agent_critical(client: TestClient) -> None:
    agent = register(client, name="nightly-summariser")
    body = client.post(
        f"/api/agents/{agent['id']}/pulses", json={"status": "error", "message": "boom"}
    ).json()
    assert body["state"] == "critical"
    assert body["reason"] == "last pulse reported an error"


def test_overview_counts_agents_and_pulses(client: TestClient) -> None:
    first = register(client)
    register(client, name="nightly-summariser")
    client.post(f"/api/agents/{first['id']}/pulses", json={"status": "ok"})

    overview = client.get("/api/overview").json()
    assert overview["agents"] == 2
    assert overview["pulses"] == 1
    assert overview["by_state"]["healthy"] == 1
    assert overview["by_state"]["unknown"] == 1


def test_deleting_an_agent_removes_its_pulses(client: TestClient) -> None:
    agent = register(client)
    client.post(f"/api/agents/{agent['id']}/pulses", json={"status": "ok"})

    assert client.delete(f"/api/agents/{agent['id']}").status_code == 204
    assert client.get(f"/api/agents/{agent['id']}").status_code == 404
    assert client.get("/api/overview").json()["pulses"] == 0


def test_unknown_agent_returns_404(client: TestClient) -> None:
    assert client.post("/api/agents/999/pulses", json={"status": "ok"}).status_code == 404


def test_invalid_pulse_status_is_rejected(client: TestClient) -> None:
    agent = register(client)
    response = client.post(f"/api/agents/{agent['id']}/pulses", json={"status": "sideways"})
    assert response.status_code == 422
