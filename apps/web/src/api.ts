import type { Agent, NewAgent, Overview, Pulse, PulseStatus } from './types'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json', ...init?.headers } : init?.headers,
  })

  if (!response.ok) {
    throw new ApiError(await readErrorDetail(response), response.status)
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown }
    if (typeof body.detail === 'string') return body.detail
    if (Array.isArray(body.detail) && body.detail.length > 0) {
      const first = body.detail[0] as { msg?: string }
      if (first?.msg) return first.msg
    }
  } catch {
    // fall through to the generic message
  }
  return `request failed with status ${response.status}`
}

export const api = {
  listAgents: () => request<Agent[]>('/api/agents'),
  overview: () => request<Overview>('/api/overview'),
  registerAgent: (agent: NewAgent) =>
    request<Agent>('/api/agents', { method: 'POST', body: JSON.stringify(agent) }),
  deleteAgent: (id: number) => request<void>(`/api/agents/${id}`, { method: 'DELETE' }),
  sendPulse: (id: number, status: PulseStatus, message?: string) =>
    request<Agent>(`/api/agents/${id}/pulses`, {
      method: 'POST',
      body: JSON.stringify({
        status,
        message: message ?? null,
        latency_ms: Math.round(Math.random() * 400) / 10,
      }),
    }),
  listPulses: (id: number) => request<Pulse[]>(`/api/agents/${id}/pulses?limit=10`),
}
