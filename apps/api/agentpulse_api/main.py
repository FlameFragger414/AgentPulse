from __future__ import annotations

from collections import Counter
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import __version__
from .database import get_session, init_db
from .health import HealthState, evaluate
from .models import Agent, Pulse
from .schemas import AgentCreate, AgentRead, Overview, PulseCreate, PulseRead
from .timeutil import utcnow

SessionDep = Annotated[Session, Depends(get_session)]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="AgentPulse",
    version=__version__,
    summary="Heartbeat collection and health scoring for autonomous agents",
    lifespan=lifespan,
)

# The dashboard normally reaches the API through the Vite proxy, but allowing
# direct browser calls keeps standalone frontends and curl-from-anywhere usable.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _to_read_model(agent: Agent) -> AgentRead:
    last_pulse = agent.pulses[0] if agent.pulses else None
    health = evaluate(
        heartbeat_interval_seconds=agent.heartbeat_interval_seconds,
        last_pulse_at=last_pulse.created_at if last_pulse else None,
        last_pulse_status=last_pulse.status if last_pulse else None,
        now=utcnow(),
    )
    return AgentRead(
        id=agent.id,
        name=agent.name,
        kind=agent.kind,
        heartbeat_interval_seconds=agent.heartbeat_interval_seconds,
        created_at=agent.created_at,
        state=health.state,
        reason=health.reason,
        seconds_since_pulse=health.seconds_since_pulse,
        pulse_count=len(agent.pulses),
        last_pulse=PulseRead.model_validate(last_pulse) if last_pulse else None,
    )


def _get_agent(session: Session, agent_id: int) -> Agent:
    agent = session.get(Agent, agent_id)
    if agent is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail=f"agent {agent_id} not found")
    return agent


@app.get("/health", tags=["meta"])
def healthcheck() -> dict[str, str]:
    return {"status": "ok", "service": "agentpulse-api", "version": __version__}


@app.get("/api/agents", response_model=list[AgentRead], tags=["agents"])
def list_agents(session: SessionDep) -> list[AgentRead]:
    agents = session.scalars(select(Agent).order_by(Agent.name)).all()
    return [_to_read_model(agent) for agent in agents]


@app.post(
    "/api/agents",
    response_model=AgentRead,
    status_code=status.HTTP_201_CREATED,
    tags=["agents"],
)
def register_agent(payload: AgentCreate, session: SessionDep) -> AgentRead:
    agent = Agent(**payload.model_dump())
    session.add(agent)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail=f"agent {payload.name!r} already exists"
        ) from exc
    session.refresh(agent)
    return _to_read_model(agent)


@app.get("/api/agents/{agent_id}", response_model=AgentRead, tags=["agents"])
def get_agent(agent_id: int, session: SessionDep) -> AgentRead:
    return _to_read_model(_get_agent(session, agent_id))


@app.delete("/api/agents/{agent_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["agents"])
def delete_agent(agent_id: int, session: SessionDep) -> None:
    session.delete(_get_agent(session, agent_id))
    session.commit()


@app.post(
    "/api/agents/{agent_id}/pulses",
    response_model=AgentRead,
    status_code=status.HTTP_201_CREATED,
    tags=["pulses"],
)
def record_pulse(agent_id: int, payload: PulseCreate, session: SessionDep) -> AgentRead:
    agent = _get_agent(session, agent_id)
    session.add(Pulse(agent_id=agent.id, **payload.model_dump()))
    session.commit()
    session.refresh(agent)
    return _to_read_model(agent)


@app.get("/api/agents/{agent_id}/pulses", response_model=list[PulseRead], tags=["pulses"])
def list_pulses(
    agent_id: int,
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=200)] = 20,
) -> list[Pulse]:
    _get_agent(session, agent_id)
    return list(
        session.scalars(
            select(Pulse)
            .where(Pulse.agent_id == agent_id)
            .order_by(Pulse.created_at.desc(), Pulse.id.desc())
            .limit(limit)
        ).all()
    )


@app.get("/api/overview", response_model=Overview, tags=["meta"])
def overview(session: SessionDep) -> Overview:
    agents = session.scalars(select(Agent)).all()
    states = Counter(_to_read_model(agent).state for agent in agents)
    return Overview(
        agents=len(agents),
        pulses=session.scalar(select(func.count(Pulse.id))) or 0,
        by_state={state: states.get(state, 0) for state in HealthState},
        generated_at=utcnow(),
    )
