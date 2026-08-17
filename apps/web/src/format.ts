import type { HealthState } from './types'

export const STATE_LABELS: Record<HealthState, string> = {
  healthy: 'Healthy',
  degraded: 'Degraded',
  critical: 'Critical',
  offline: 'Offline',
  unknown: 'Awaiting first pulse',
}

/** Rough, human-sized description of an age in seconds. */
export function formatAge(seconds: number | null): string {
  if (seconds === null) return 'never'
  if (seconds < 1) return 'just now'
  if (seconds < 60) return `${Math.floor(seconds)}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86_400)}d ago`
}

/** Heartbeat intervals are configured in seconds but usually read as minutes. */
export function formatInterval(seconds: number): string {
  if (seconds >= 3600 && seconds % 3600 === 0) return `${seconds / 3600}h`
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60}m`
  return `${seconds}s`
}

export function formatLatency(latencyMs: number | null | undefined): string {
  if (latencyMs === null || latencyMs === undefined) return '—'
  return latencyMs >= 1000 ? `${(latencyMs / 1000).toFixed(2)}s` : `${latencyMs.toFixed(1)}ms`
}

/** Worst-first so the dashboard surfaces problems at the top. */
const STATE_WEIGHT: Record<HealthState, number> = {
  critical: 0,
  offline: 1,
  degraded: 2,
  unknown: 3,
  healthy: 4,
}

export function compareBySeverity(a: HealthState, b: HealthState): number {
  return STATE_WEIGHT[a] - STATE_WEIGHT[b]
}
