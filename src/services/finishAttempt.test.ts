import { beforeEach, describe, expect, it } from 'vitest'
import { createAttempt } from '../db/attempts'
import { db, type Attempt } from '../db/db'
import { makeQuestion, montenegro } from '../engine/fixtures'
import type { Item, FullScore, PercentScore } from '../engine/types'
import type { Question } from '../schemas/question'
import { finishAttempt } from './finishAttempt'

const START = 1_700_000_000_000

// portuguese: p0 answer 0, p1 answer 1, p2 answer 2; the learner picks 0, 1, 0.
const questions: Question[] = [0, 1, 2].map((answer) =>
  makeQuestion({ id: `p${answer}`, subject: 'portuguese', answer }),
)
const item = (question_id: string, response: number | null): Item => ({
  question_id,
  option_order: [0, 1, 2, 3],
  response,
  flagged: false,
})

const make = (id: string, mode: 'full' | 'mini'): Attempt => ({
  id,
  profile_id: montenegro.id,
  mode,
  started_at: START,
  finished_at: null,
  remaining_s: mode === 'full' ? 12600 : 0,
  items: [item('p0', 0), item('p1', 1), item('p2', 0)],
  current_index: 2,
  warnings: [],
  result: null,
})

const deps = { profile: montenegro, questions }

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('finishAttempt', () => {
  it('stores result finished_at and remaining_s', async () => {
    await createAttempt(make('a', 'full'))
    const now = START + 600_000

    await finishAttempt('a', now, deps)

    const saved = (await db.attempts.get('a'))!
    expect(saved.finished_at).toBe(now)
    expect(saved.remaining_s).toBe(12000)
    const result = saved.result as FullScore
    expect(result.total).toBe(3)
    expect(result.status).toBe('eliminated')
    expect(result.components[0]).toMatchObject({ subject: 'portuguese', correct: 2, points: 3 })
    expect(result.missing).toEqual([])
  })

  it('finishing twice stores one result', async () => {
    await createAttempt(make('a', 'full'))

    const [first, second] = await Promise.all([
      finishAttempt('a', START + 1000, deps),
      finishAttempt('a', START + 2000, deps),
    ])
    const later = await finishAttempt('a', START + 9000, deps)

    expect(await db.attempts.count()).toBe(1)
    const saved = (await db.attempts.get('a'))!
    expect(saved.finished_at).toBe(first.finished_at)
    expect(second.finished_at).toBe(first.finished_at)
    expect(later).toEqual(saved)
    // the first transaction wins, so the second call changes nothing
    expect(saved.finished_at).toBe(START + 1000)
    expect(saved.remaining_s).toBe(12599)
    expect((saved.result as FullScore).total).toBe(3)
  })

  it('finishes expired attempt with remaining_s 0', async () => {
    await createAttempt(make('a', 'full'))
    const now = START + 13_000_000

    await finishAttempt('a', now, deps)

    const saved = (await db.attempts.get('a'))!
    expect(saved.remaining_s).toBe(0)
    expect(saved.finished_at).toBe(now)
    expect(saved.result).not.toBeNull()
  })

  it('finishes mini attempt with result', async () => {
    await createAttempt(make('m', 'mini'))
    const now = START + 300_000

    await finishAttempt('m', now, deps)

    const saved = (await db.attempts.get('m'))!
    expect(saved.finished_at).toBe(now)
    expect(saved.remaining_s).toBe(0)
    expect((saved.result as PercentScore).overall).toEqual({ correct: 2, total: 3, percent: 67 })
    expect((saved.result as PercentScore).subjects.portuguese).toEqual({
      correct: 2,
      total: 3,
      percent: 67,
    })
  })
})
