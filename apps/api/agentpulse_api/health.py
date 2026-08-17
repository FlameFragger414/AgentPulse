"""Health scoring for agents.

Kept free of database and framework imports so the rules can be unit tested
directly.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from .timeutil import as_utc

# An agent is expected to report once per heartbeat interval. These multiples
# define how much slack it gets before it is considered late, then gone.
LATE_INTERVALS = 2
OFFLINE_INTERVALS = 4


class PulseStatus(StrEnum):
    OK = "ok"
    WARN = "warn"
    ERROR = "error"


class HealthState(StrEnum):
    HEALTHY = "healthy"
    DEGRADED = "degraded"
    CRITICAL = "critical"
    OFFLINE = "offline"
    UNKNOWN = "unknown"


@dataclass(frozen=True)
class Health:
    state: HealthState
    reason: str
    seconds_since_pulse: float | None


def evaluate(
    *,
    heartbeat_interval_seconds: int,
    last_pulse_at: datetime | None,
    last_pulse_status: PulseStatus | str | None,
    now: datetime,
) -> Health:
    if last_pulse_at is None or last_pulse_status is None:
        return Health(HealthState.UNKNOWN, "no pulses received yet", None)

    age = (as_utc(now) - as_utc(last_pulse_at)).total_seconds()
    interval = max(heartbeat_interval_seconds, 1)
    status = PulseStatus(last_pulse_status)

    if age > interval * OFFLINE_INTERVALS:
        return Health(HealthState.OFFLINE, f"silent for {int(age)}s", age)
    if status is PulseStatus.ERROR:
        return Health(HealthState.CRITICAL, "last pulse reported an error", age)
    if status is PulseStatus.WARN:
        return Health(HealthState.DEGRADED, "last pulse reported a warning", age)
    if age > interval * LATE_INTERVALS:
        return Health(HealthState.DEGRADED, f"late by {int(age - interval)}s", age)
    return Health(HealthState.HEALTHY, "reporting on schedule", age)
