"""UTC helpers.

SQLite drops tzinfo on write, so every datetime read back from the database is
naive. Everything in AgentPulse is stored in UTC, so `as_utc` re-attaches it.
"""

from datetime import UTC, datetime


def utcnow() -> datetime:
    return datetime.now(UTC)


def as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)
