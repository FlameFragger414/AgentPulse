import { describe, expect, it } from 'vitest'
import { compareBySeverity, formatAge, formatInterval, formatLatency } from './format'
import type { HealthState } from './types'

describe('formatAge', () => {
  it.each([
    [null, 'never'],
    [0.2, 'just now'],
    [42, '42s ago'],
    [90, '1m ago'],
    [7200, '2h ago'],
    [172_800, '2d ago'],
  ])('formats %p as %p', (seconds, expected) => {
    expect(formatAge(seconds)).toBe(expected)
  })
})

describe('formatInterval', () => {
  it.each([
    [30, '30s'],
    [90, '90s'],
    [300, '5m'],
    [900, '15m'],
    [7200, '2h'],
  ])('formats %p as %p', (seconds, expected) => {
    expect(formatInterval(seconds)).toBe(expected)
  })
})

describe('formatLatency', () => {
  it('renders milliseconds with one decimal', () => {
    expect(formatLatency(12.34)).toBe('12.3ms')
  })

  it('switches to seconds above a second', () => {
    expect(formatLatency(2500)).toBe('2.50s')
  })

  it('renders a dash when there is no measurement', () => {
    expect(formatLatency(null)).toBe('—')
    expect(formatLatency(undefined)).toBe('—')
  })
})

describe('compareBySeverity', () => {
  it('sorts the worst states first', () => {
    const states: HealthState[] = ['healthy', 'offline', 'critical', 'unknown', 'degraded']
    expect([...states].sort(compareBySeverity)).toEqual([
      'critical',
      'offline',
      'degraded',
      'unknown',
      'healthy',
    ])
  })
})
