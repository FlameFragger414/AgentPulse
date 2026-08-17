import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from './api'
import { AgentCard } from './components/AgentCard'
import { OverviewBar } from './components/OverviewBar'
import { RegisterAgentForm } from './components/RegisterAgentForm'
import { compareBySeverity } from './format'
import type { Agent, NewAgent, Overview, PulseStatus } from './types'

const REFRESH_MS = 5000

export default function App() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [overview, setOverview] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [nextAgents, nextOverview] = await Promise.all([api.listAgents(), api.overview()])
      setAgents(nextAgents)
      setOverview(nextOverview)
      setError(null)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'cannot reach the AgentPulse API')
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    const tick = () => void refresh()
    const initial = setTimeout(tick, 0)
    const timer = setInterval(tick, REFRESH_MS)
    return () => {
      clearTimeout(initial)
      clearInterval(timer)
    }
  }, [refresh])

  const withRefresh = async (id: number | null, action: () => Promise<unknown>) => {
    setBusyId(id)
    try {
      await action()
      await refresh()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'the request failed')
    } finally {
      setBusyId(null)
    }
  }

  const handleRegister = async (agent: NewAgent) => {
    await withRefresh(null, () => api.registerAgent(agent))
  }

  const handlePulse = (agent: Agent, status: PulseStatus) => {
    void withRefresh(agent.id, () =>
      api.sendPulse(agent.id, status, `manual ${status} pulse from the dashboard`),
    )
  }

  const handleDelete = (agent: Agent) => {
    void withRefresh(agent.id, () => api.deleteAgent(agent.id))
  }

  const sorted = [...agents].sort(
    (a, b) => compareBySeverity(a.state, b.state) || a.name.localeCompare(b.name),
  )

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1>AgentPulse</h1>
          <p>Heartbeat monitoring for your autonomous agents</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => void refresh()}>
          Refresh
        </button>
      </header>

      <OverviewBar overview={overview} />
      <RegisterAgentForm onSubmit={handleRegister} />

      {error && (
        <p className="banner banner--error" role="alert">
          {error}
        </p>
      )}

      {loaded && agents.length === 0 && !error && (
        <p className="banner">No agents registered yet. Add one above to start tracking pulses.</p>
      )}

      <section className="grid">
        {sorted.map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            busy={busyId === agent.id}
            onPulse={handlePulse}
            onDelete={handleDelete}
          />
        ))}
      </section>
    </div>
  )
}
