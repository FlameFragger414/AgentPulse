import { formatAge, formatInterval, formatLatency } from '../format'
import type { Agent, PulseStatus } from '../types'
import { StatePill } from './StatePill'

interface Props {
  agent: Agent
  busy?: boolean
  onPulse: (agent: Agent, status: PulseStatus) => void
  onDelete: (agent: Agent) => void
}

const PULSE_BUTTONS: { status: PulseStatus; label: string }[] = [
  { status: 'ok', label: 'Send OK pulse' },
  { status: 'warn', label: 'Warn' },
  { status: 'error', label: 'Error' },
]

export function AgentCard({ agent, busy = false, onPulse, onDelete }: Props) {
  return (
    <article className={`card card--${agent.state}`} data-testid={`agent-${agent.id}`}>
      <header className="card__header">
        <div>
          <h3>{agent.name}</h3>
          <p className="card__kind">
            {agent.kind} · every {formatInterval(agent.heartbeat_interval_seconds)}
          </p>
        </div>
        <StatePill state={agent.state} />
      </header>

      <dl className="card__stats">
        <div>
          <dt>Last pulse</dt>
          <dd>{formatAge(agent.seconds_since_pulse)}</dd>
        </div>
        <div>
          <dt>Latency</dt>
          <dd>{formatLatency(agent.last_pulse?.latency_ms)}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{agent.pulse_count}</dd>
        </div>
      </dl>

      <p className="card__reason">{agent.last_pulse?.message ?? agent.reason}</p>

      <footer className="card__actions">
        {PULSE_BUTTONS.map(({ status, label }) => (
          <button
            key={status}
            type="button"
            className={`btn btn--${status}`}
            disabled={busy}
            onClick={() => onPulse(agent, status)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn--ghost"
          disabled={busy}
          onClick={() => onDelete(agent)}
          aria-label={`Remove ${agent.name}`}
        >
          Remove
        </button>
      </footer>
    </article>
  )
}
