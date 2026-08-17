import { useState, type FormEvent } from 'react'
import type { NewAgent } from '../types'

interface Props {
  onSubmit: (agent: NewAgent) => Promise<void>
  disabled?: boolean
}

const KINDS = ['worker', 'scheduler', 'evaluator', 'router'] as const

export function RegisterAgentForm({ onSubmit, disabled = false }: Props) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState<string>(KINDS[0])
  const [interval, setInterval] = useState(30)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || submitting) return

    setSubmitting(true)
    try {
      await onSubmit({ name: trimmed, kind, heartbeat_interval_seconds: interval })
      setName('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="register" onSubmit={handleSubmit} aria-label="Register agent">
      <label>
        <span>Agent name</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="retrieval-worker"
          maxLength={80}
          required
        />
      </label>
      <label>
        <span>Kind</span>
        <select value={kind} onChange={(event) => setKind(event.target.value)}>
          {KINDS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Heartbeat (s)</span>
        <input
          type="number"
          min={1}
          max={86400}
          value={interval}
          onChange={(event) => setInterval(Number(event.target.value))}
        />
      </label>
      <button type="submit" className="btn btn--primary" disabled={disabled || submitting}>
        {submitting ? 'Registering…' : 'Register agent'}
      </button>
    </form>
  )
}
