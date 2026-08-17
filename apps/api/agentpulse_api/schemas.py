from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from .health import HealthState, PulseStatus
from .timeutil import as_utc

# Timestamps come back from SQLite without tzinfo; normalise them so responses
# always carry an explicit UTC offset.
UtcDatetime = Annotated[datetime, AfterValidator(as_utc)]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class AgentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    kind: str = Field(default="worker", min_length=1, max_length=40)
    heartbeat_interval_seconds: int = Field(default=30, ge=1, le=86_400)


class PulseCreate(BaseModel):
    status: PulseStatus = PulseStatus.OK
    latency_ms: float | None = Field(default=None, ge=0)
    message: str | None = Field(default=None, max_length=280)


class PulseRead(ORMModel):
    id: int
    agent_id: int
    status: PulseStatus
    latency_ms: float | None
    message: str | None
    created_at: UtcDatetime


class AgentRead(ORMModel):
    id: int
    name: str
    kind: str
    heartbeat_interval_seconds: int
    created_at: UtcDatetime
    state: HealthState
    reason: str
    seconds_since_pulse: float | None
    pulse_count: int
    last_pulse: PulseRead | None


class Overview(BaseModel):
    agents: int
    pulses: int
    by_state: dict[HealthState, int]
    generated_at: UtcDatetime
