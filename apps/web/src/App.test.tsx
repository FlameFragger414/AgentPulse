import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { makeAgent, makeOverview } from './test/factories'
import type { Agent } from './types'

interface RecordedCall {
  url: string
  method: string
  body: unknown
}

/** Minimal in-memory stand-in for the AgentPulse API. */
function stubApi(initialAgents: Agent[]) {
  const agents = [...initialAgents]
  const calls: RecordedCall[] = []

  const respond = (status: number, data: unknown) =>
    ({ ok: status < 400, status, json: async () => data }) as Response

  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ url: input, method, body })

    if (input === '/api/agents' && method === 'GET') return respond(200, agents)
    if (input === '/api/overview') {
      return respond(200, makeOverview({ agents: agents.length, pulses: agents.length * 2 }))
    }
    if (input === '/api/agents' && method === 'POST') {
      const created = makeAgent({
        id: agents.length + 1,
        name: body.name,
        kind: body.kind,
        heartbeat_interval_seconds: body.heartbeat_interval_seconds,
        state: 'unknown',
        reason: 'no pulses received yet',
        seconds_since_pulse: null,
        pulse_count: 0,
        last_pulse: null,
      })
      agents.push(created)
      return respond(201, created)
    }
    if (/\/api\/agents\/\d+\/pulses$/.test(input) && method === 'POST') {
      const id = Number(input.split('/')[3])
      const index = agents.findIndex((agent) => agent.id === id)
      const current = agents[index]
      if (current) agents[index] = { ...current, state: 'healthy', pulse_count: 1 }
      return respond(201, agents[index])
    }
    return respond(404, { detail: `unexpected request: ${method} ${input}` })
  })

  vi.stubGlobal('fetch', fetchMock)
  return { calls }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('App', () => {
  it('renders the fleet returned by the API', async () => {
    stubApi([makeAgent()])
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'ingest-worker' })).toBeInTheDocument()
    expect(screen.getByLabelText('Fleet overview')).toHaveTextContent('Agents')
  })

  it('registers a new agent and shows it awaiting its first pulse', async () => {
    const { calls } = stubApi([])
    render(<App />)

    await userEvent.type(await screen.findByLabelText('Agent name'), 'retrieval-worker')
    await userEvent.click(screen.getByRole('button', { name: 'Register agent' }))

    expect(await screen.findByRole('heading', { name: 'retrieval-worker' })).toBeInTheDocument()
    expect(screen.getByTestId('state-pill')).toHaveTextContent('Awaiting first pulse')
    expect(calls).toContainEqual({
      url: '/api/agents',
      method: 'POST',
      body: { name: 'retrieval-worker', kind: 'worker', heartbeat_interval_seconds: 30 },
    })
  })

  it('sends a pulse for an agent and refreshes its health', async () => {
    const { calls } = stubApi([
      makeAgent({ state: 'unknown', pulse_count: 0, seconds_since_pulse: null, last_pulse: null }),
    ])
    render(<App />)

    await userEvent.click(await screen.findByRole('button', { name: 'Send OK pulse' }))

    await waitFor(() => expect(screen.getByTestId('state-pill')).toHaveTextContent('Healthy'))
    const pulse = calls.find((call) => call.url === '/api/agents/1/pulses')
    expect(pulse?.body).toMatchObject({ status: 'ok' })
  })

  it('surfaces an error banner when the API is unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    )
    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('cannot reach the AgentPulse API')
  })
})
