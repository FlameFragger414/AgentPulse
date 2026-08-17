export const HEALTH_STATES = ['healthy', 'degraded', 'critical', 'offline', 'unknown'] as const
export type HealthState = (typeof HEALTH_STATES)[number]

export const PULSE_STATUSES = ['ok', 'warn', 'error'] as const
export type PulseStatus = (typeof PULSE_STATUSES)[number]

export interface Pulse {
  id: number
  agent_id: number
  status: PulseStatus
  latency_ms: number | null
  message: string | null
  created_at: string
}

export interface Agent {
  id: number
  name: string
  kind: string
  heartbeat_interval_seconds: number
  created_at: string
  state: HealthState
  reason: string
  seconds_since_pulse: number | null
  pulse_count: number
  last_pulse: Pulse | null
}

export interface Overview {
  agents: number
  pulses: number
  by_state: Record<HealthState, number>
  generated_at: string
}

export interface NewAgent {
  name: string
  kind: string
  heartbeat_interval_seconds: number
}
