import { STATE_LABELS } from '../format'
import type { HealthState } from '../types'

export function StatePill({ state }: { state: HealthState }) {
  return (
    <span className={`pill pill--${state}`} data-testid="state-pill">
      {STATE_LABELS[state]}
    </span>
  )
}
