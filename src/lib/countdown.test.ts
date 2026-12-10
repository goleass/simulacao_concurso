import { describe, expect, it } from 'vitest'
import { formatCountdown, remainingSeconds } from './countdown'

const START = 1_700_000_000_000

describe('countdown', () => {
  it('remaining equals duration minus elapsed since started_at', () => {
    expect(remainingSeconds(START, 210, START)).toBe(12600)
    expect(remainingSeconds(START, 210, START + 1000)).toBe(12599)
    expect(remainingSeconds(START, 210, START + 600_000)).toBe(12000)
    expect(remainingSeconds(START, 10, START + 1500)).toBe(599)
  })

  it('formats 12599 seconds as 3:29:59', () => {
    expect(formatCountdown(12599)).toBe('3:29:59')
    expect(formatCountdown(12600)).toBe('3:30:00')
    expect(formatCountdown(3661)).toBe('1:01:01')
    expect(formatCountdown(59)).toBe('0:00:59')
    expect(formatCountdown(0)).toBe('0:00:00')
  })

  it('recomputes after a gap while closed', () => {
    const before = remainingSeconds(START, 210, START + 60_000)
    const after = remainingSeconds(START, 210, START + 60_000 + 2 * 3600_000)
    expect(before).toBe(12540)
    expect(after).toBe(12540 - 7200)
  })

  it('never goes below zero', () => {
    expect(remainingSeconds(START, 210, START + 12_600_000)).toBe(0)
    expect(remainingSeconds(START, 210, START + 12_600_999)).toBe(0)
    expect(remainingSeconds(START, 210, START + 99_999_999)).toBe(0)
  })
})
