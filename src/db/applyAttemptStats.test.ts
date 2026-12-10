import { describe, expect, it } from 'vitest'
import { makeQuestion, makeStats } from '../engine/fixtures'
import type { Item, QuestionStats, StatsMap } from '../engine/types'
import type { Attempt } from './db'
import { computeAttemptStats } from './applyAttemptStats'

const FINISHED = 1_700_000_900_000

// every question's right answer is option 1
const questions = ['q1', 'q2', 'q3'].map((id) => makeQuestion({ id, answer: 1 }))
const item = (question_id: string, response: number | null): Item => ({
  question_id,
  option_order: [0, 1, 2, 3],
  response,
  flagged: false,
})
const attemptOf = (mode: Attempt['mode'], items: Item[]): Attempt => ({
  id: 'a',
  profile_id: 'p',
  mode,
  started_at: 1_700_000_000_000,
  finished_at: FINISHED,
  remaining_s: 0,
  items,
  current_index: 0,
  warnings: [],
  result: null,
})
const compute = (attempt: Attempt, prev: StatsMap = {}): QuestionStats[] =>
  computeAttemptStats(attempt, prev, FINISHED, questions)

describe('computeAttemptStats', () => {
  it('increments seen and sets last_seen_at', () => {
    const prev = { q1: makeStats('q1', { seen: 4, last_seen_at: 5 }) }
    const [row] = compute(attemptOf('full', [item('q1', 1)]), prev)
    expect(row.seen).toBe(5)
    expect(row.last_seen_at).toBe(FINISHED)
    expect(row.question_id).toBe('q1')
  })

  it('counts a correct item', () => {
    const prev = { q1: makeStats('q1', { correct: 2, correct_streak: 0, in_mistakes: false }) }
    const [row] = compute(attemptOf('full', [item('q1', 1)]), prev)
    expect(row).toMatchObject({ correct: 3, wrong: 0, correct_streak: 1, in_mistakes: false })
  })

  it('counts wrong and blank items as errors', () => {
    const prev = {
      q1: makeStats('q1', { wrong: 1, correct_streak: 1, in_mistakes: false }),
      q2: makeStats('q2', { wrong: 0, correct_streak: 1, in_mistakes: false }),
    }
    const rows = compute(attemptOf('full', [item('q1', 2), item('q2', null)]), prev)
    expect(rows[0]).toMatchObject({ question_id: 'q1', wrong: 2, correct_streak: 0, in_mistakes: true })
    expect(rows[1]).toMatchObject({ question_id: 'q2', wrong: 1, correct_streak: 0, in_mistakes: true })
  })

  it('counts a blank item of a mini attempt as wrong', () => {
    const rows = compute(attemptOf('mini', [item('q3', null)]))
    expect(rows).toEqual([
      {
        question_id: 'q3',
        seen: 1,
        correct: 0,
        wrong: 1,
        last_seen_at: FINISHED,
        correct_streak: 0,
        in_mistakes: true,
      },
    ])
  })

  it('leaves the notebook at streak 2', () => {
    const prev = {
      q1: makeStats('q1', { correct_streak: 1, in_mistakes: true }),
      q2: makeStats('q2', { correct_streak: 0, in_mistakes: true }),
      // a streak well above the threshold still leaves the notebook
      q3: makeStats('q3', { correct_streak: 7, in_mistakes: true }),
    }
    const rows = compute(attemptOf('mistakes', [item('q1', 1), item('q2', 1), item('q3', 1)]), prev)
    expect(rows[0]).toMatchObject({ question_id: 'q1', correct_streak: 2, in_mistakes: false })
    expect(rows[1]).toMatchObject({ question_id: 'q2', correct_streak: 1, in_mistakes: true })
    expect(rows[2]).toMatchObject({ question_id: 'q3', correct_streak: 8, in_mistakes: false })
  })

  it('skips unanswered items of a mistakes attempt', () => {
    const rows = compute(attemptOf('mistakes', [item('q1', 2), item('q2', null), item('q3', 1)]))
    expect(rows.map((r) => r.question_id)).toEqual(['q1', 'q3'])
  })

  it('advances the streak of a notebook question answered in a full attempt', () => {
    const prev = { q1: makeStats('q1', { correct_streak: 1, in_mistakes: true }) }
    const [row] = compute(attemptOf('full', [item('q1', 1)]), prev)
    expect(row).toMatchObject({ correct_streak: 2, in_mistakes: false })
  })
})
