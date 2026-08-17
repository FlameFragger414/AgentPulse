from __future__ import annotations

from datetime import timedelta

import pytest

from agentpulse_api.health import HealthState, PulseStatus, evaluate
from agentpulse_api.timeutil import utcnow

NOW = utcnow()


def _evaluate(*, age_seconds: float | None, status: str = "ok", interval: int = 30):
    return evaluate(
        heartbeat_interval_seconds=interval,
        last_pulse_at=None if age_seconds is None else NOW - timedelta(seconds=age_seconds),
        last_pulse_status=None if age_seconds is None else status,
        now=NOW,
    )


def test_agent_without_pulses_is_unknown() -> None:
    assert _evaluate(age_seconds=None).state is HealthState.UNKNOWN


@pytest.mark.parametrize("age", [0, 5, 59])
def test_recent_ok_pulse_is_healthy(age: int) -> None:
    assert _evaluate(age_seconds=age).state is HealthState.HEALTHY


def test_late_but_ok_pulse_is_degraded() -> None:
    health = _evaluate(age_seconds=75)
    assert health.state is HealthState.DEGRADED
    assert "late by" in health.reason


def test_warn_pulse_is_degraded() -> None:
    assert _evaluate(age_seconds=1, status=PulseStatus.WARN).state is HealthState.DEGRADED


def test_error_pulse_is_critical() -> None:
    assert _evaluate(age_seconds=1, status=PulseStatus.ERROR).state is HealthState.CRITICAL


def test_silence_beats_error_severity() -> None:
    assert _evaluate(age_seconds=600, status=PulseStatus.ERROR).state is HealthState.OFFLINE


def test_naive_timestamps_are_treated_as_utc() -> None:
    health = evaluate(
        heartbeat_interval_seconds=30,
        last_pulse_at=(NOW - timedelta(seconds=10)).replace(tzinfo=None),
        last_pulse_status="ok",
        now=NOW,
    )
    assert health.state is HealthState.HEALTHY
    assert health.seconds_since_pulse == pytest.approx(10, abs=1)
