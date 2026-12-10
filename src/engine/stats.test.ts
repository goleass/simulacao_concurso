import { describe, expect, it } from 'vitest'
import { nextStats } from './stats'
import type { Outcome, QuestionStats } from './types'

type Counters = Omit<QuestionStats, 'question_id'>

const replay = (outcomes: Outcome[]): Counters => {
  let stats: Counters | undefined
  outcomes.forEach((o, i) => {
    stats = nextStats(stats && { question_id: 'q', ...stats }, o, 1000 + i)
  })
  return stats!
}

describe('stats', () => {
  it('ENG-37 every outcome updates seen and last_seen_at', () => {
    const first = nextStats(undefined, 'correct', 500)
    expect(first.seen).toBe(1)
    expect(first.last_seen_at).toBe(500)
    const prev: QuestionStats = {
      question_id: 'q',
      seen: 4,
      correct: 2,
      wrong: 2,
      last_seen_at: 100,
      correct_streak: 0,
      in_mistakes: true,
    }
    for (const outcome of ['correct', 'wrong', 'blank'] as const) {
      const next = nextStats(prev, outcome, 900)
      expect(next.seen).toBe(5)
      expect(next.last_seen_at).toBe(900)
    }
  })

  it('ENG-38 wrong or blank enters the notebook', () => {
    for (const outcome of ['wrong', 'blank'] as const) {
      const fresh = nextStats(undefined, outcome, 1)
      expect(fresh).toEqual({
        seen: 1,
        correct: 0,
        wrong: 1,
        last_seen_at: 1,
        correct_streak: 0,
        in_mistakes: true,
      })
      const afterStreak = replay(['correct', 'correct', outcome])
      expect(afterStreak.wrong).toBe(1)
      expect(afterStreak.correct).toBe(2)
      expect(afterStreak.correct_streak).toBe(0)
      expect(afterStreak.in_mistakes).toBe(true)
    }
  })

  it('ENG-39 correct increments the streak', () => {
    const fresh = nextStats(undefined, 'correct', 1)
    expect(fresh).toEqual({
      seen: 1,
      correct: 1,
      wrong: 0,
      last_seen_at: 1,
      correct_streak: 1,
      in_mistakes: false,
    })
    const third = replay(['correct', 'correct', 'correct'])
    expect(third.correct).toBe(3)
    expect(third.correct_streak).toBe(3)
    expect(third.wrong).toBe(0)
  })

  it('ENG-40 two consecutive correct leave the notebook', () => {
    const afterOne = replay(['wrong', 'correct'])
    expect(afterOne.correct_streak).toBe(1)
    expect(afterOne.in_mistakes).toBe(true)
    const afterTwo = replay(['wrong', 'correct', 'correct'])
    expect(afterTwo.correct_streak).toBe(2)
    expect(afterTwo.in_mistakes).toBe(false)
    const interrupted = replay(['wrong', 'correct', 'wrong'])
    expect(interrupted.correct_streak).toBe(0)
    expect(interrupted.in_mistakes).toBe(true)
    const interruptedThenTwo = replay(['wrong', 'correct', 'wrong', 'correct', 'correct'])
    expect(interruptedThenTwo.in_mistakes).toBe(false)
  })
})
