import { STATE_LABELS } from '../format'
import { HEALTH_STATES, type Overview } from '../types'

interface Props {
  overview: Overview | null
}

export function OverviewBar({ overview }: Props) {
  const tiles = [
    { key: 'agents', label: 'Agents', value: overview?.agents ?? 0 },
    { key: 'pulses', label: 'Pulses', value: overview?.pulses ?? 0 },
    ...HEALTH_STATES.filter((state) => state !== 'unknown').map((state) => ({
      key: state,
      label: STATE_LABELS[state],
      value: overview?.by_state[state] ?? 0,
    })),
  ]

  return (
    <section className="overview" aria-label="Fleet overview">
      {tiles.map((tile) => (
        <div key={tile.key} className={`tile tile--${tile.key}`}>
          <span className="tile__value">{tile.value}</span>
          <span className="tile__label">{tile.label}</span>
        </div>
      ))}
    </section>
  )
}
