from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

from .timeutil import utcnow


class Base(DeclarativeBase):
    pass


class Agent(Base):
    __tablename__ = "agents"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    kind: Mapped[str] = mapped_column(String(40), default="worker")
    heartbeat_interval_seconds: Mapped[int] = mapped_column(default=30)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    pulses: Mapped[list[Pulse]] = relationship(
        back_populates="agent",
        cascade="all, delete-orphan",
        order_by="Pulse.created_at.desc()",
        lazy="selectin",
    )


class Pulse(Base):
    __tablename__ = "pulses"

    id: Mapped[int] = mapped_column(primary_key=True)
    agent_id: Mapped[int] = mapped_column(ForeignKey("agents.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(10), default="ok")
    latency_ms: Mapped[float | None] = mapped_column(default=None)
    message: Mapped[str | None] = mapped_column(String(280), default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    agent: Mapped[Agent] = relationship(back_populates="pulses")


Index("ix_pulses_agent_created", Pulse.agent_id, Pulse.created_at.desc())
