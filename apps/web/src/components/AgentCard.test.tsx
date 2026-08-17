import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeAgent } from '../test/factories'
import { AgentCard } from './AgentCard'

const noop = () => {}

describe('AgentCard', () => {
  it('shows the agent identity, health and latest pulse', () => {
    render(<AgentCard agent={makeAgent()} onPulse={noop} onDelete={noop} />)

    expect(screen.getByRole('heading', { name: 'ingest-worker' })).toBeInTheDocument()
    expect(screen.getByTestId('state-pill')).toHaveTextContent('Healthy')
    expect(screen.getByText('worker · every 30s')).toBeInTheDocument()
    expect(screen.getByText('4s ago')).toBeInTheDocument()
    expect(screen.getByText('41.2ms')).toBeInTheDocument()
    expect(screen.getByText('batch 8813 committed')).toBeInTheDocument()
  })

  it('falls back to the health reason before the first pulse', () => {
    const agent = makeAgent({
      state: 'unknown',
      reason: 'no pulses received yet',
      seconds_since_pulse: null,
      pulse_count: 0,
      last_pulse: null,
    })
    render(<AgentCard agent={agent} onPulse={noop} onDelete={noop} />)

    expect(screen.getByTestId('state-pill')).toHaveTextContent('Awaiting first pulse')
    expect(screen.getByText('no pulses received yet')).toBeInTheDocument()
    expect(screen.getByText('never')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('reports the chosen pulse status to its parent', async () => {
    const agent = makeAgent()
    const onPulse = vi.fn()
    render(<AgentCard agent={agent} onPulse={onPulse} onDelete={noop} />)

    await userEvent.click(screen.getByRole('button', { name: 'Warn' }))

    expect(onPulse).toHaveBeenCalledWith(agent, 'warn')
  })

  it('disables the actions while a request is in flight', () => {
    render(<AgentCard agent={makeAgent()} busy onPulse={noop} onDelete={noop} />)

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled()
    }
  })
})
