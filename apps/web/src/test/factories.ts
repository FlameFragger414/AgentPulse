import type { Agent, Overview } from '../types'

export function makeAgent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: 1,
    name: 'ingest-worker',
    kind: 'worker',
    heartbeat_interval_seconds: 30,
    created_at: '2026-01-01T00:00:00+00:00',
    state: 'healthy',
    reason: 'reporting on schedule',
    seconds_since_pulse: 4,
    pulse_count: 12,
    last_pulse: {
      id: 12,
      agent_id: 1,
      status: 'ok',
      latency_ms: 41.2,
      message: 'batch 8813 committed',
      created_at: '2026-01-01T00:00:00+00:00',
    },
    ...overrides,
  }
}

export function makeOverview(overrides: Partial<Overview> = {}): Overview {
  return {
    agents: 1,
    pulses: 12,
    by_state: { healthy: 1, degraded: 0, critical: 0, offline: 0, unknown: 0 },
    generated_at: '2026-01-01T00:00:00+00:00',
    ...overrides,
  }
}
