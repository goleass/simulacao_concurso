import { describe, expect, it } from 'vitest'
import type { Attempt } from '../db/db'
import { montenegro } from '../engine/fixtures'
import { formatGrade, formatTimeSpent } from './format'

const START = 1_700_000_000_000
const MIN = 60_000

const attempt = (minutes: number, mode: Attempt['mode'] = 'full'): Attempt => ({
  id: 'a',
  profile_id: montenegro.id,
  mode,
  started_at: START,
  finished_at: START + minutes * MIN,
  remaining_s: 0,
  items: [],
  current_index: 0,
  warnings: [],
  result: null,
})

describe('formatGrade', () => {
  it('formats 52.5 of 80 with two decimals and decimal comma', () => {
    expect(formatGrade(52.5, 80)).toBe('52,50 de 80,00')
  })

  it('formats zero points', () => {
    expect(formatGrade(0, 80)).toBe('0,00 de 80,00')
  })
})

describe('formatTimeSpent', () => {
  it('formats hours and minutes', () => {
    expect(formatTimeSpent(attempt(65), montenegro)).toBe('1h 05min')
    expect(formatTimeSpent(attempt(42), montenegro)).toBe('42min')
  })

  it('uses the profile duration on timeout', () => {
    expect(montenegro.duration_min).toBe(210)
    expect(formatTimeSpent(attempt(210), montenegro)).toBe('3h 30min')
    // finished late by the expiry path: still the profile duration
    expect(formatTimeSpent(attempt(500), montenegro)).toBe('3h 30min')
  })

  it('shows the real time one minute before the limit', () => {
    expect(formatTimeSpent(attempt(209), montenegro)).toBe('3h 29min')
  })
})
