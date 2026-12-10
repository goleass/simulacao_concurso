import { beforeEach, describe, expect, it } from 'vitest'
import { createAttempt, discardInProgress } from './attempts'
import { db, type Attempt } from './db'
import { makeQuestion, makeStats, montenegro } from '../engine/fixtures'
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

describe('finishAttempt mistakes result', () => {
  it('scores only the answered items of an ended mistakes attempt', async () => {
    const bank = ['p0', 'p1', 'p2', 'p3', 'p4'].map((id) =>
      makeQuestion({ id, subject: 'portuguese', answer: 0 }),
    )
    await createAttempt({
      ...make('x', 'mini'),
      mode: 'mistakes',
      // 5 items, 2 answered, 1 right (answer 0); the other 3 were skipped
      items: [item('p0', 0), item('p1', 1), item('p2', null), item('p3', null), item('p4', null)],
    })

    await finishAttempt('x', START + 1, { profile: montenegro, questions: bank })

    const result = (await db.attempts.get('x'))!.result as PercentScore
    expect(result.overall).toEqual({ correct: 1, total: 2, percent: 50 })
    expect(result.subjects.portuguese).toEqual({ correct: 1, total: 2, percent: 50 })
  })
})

describe('finishAttempt stats', () => {
  // m0, k0 and k1 have answer 0; options are never shuffled in these attempts.
  const statQuestions: Question[] = [
    ...questions,
    makeQuestion({ id: 'm0', subject: 'computing', answer: 0 }),
    makeQuestion({ id: 'k0', subject: 'computing', answer: 0 }),
    makeQuestion({ id: 'k1', subject: 'computing', answer: 0 }),
  ]
  const statDeps = { profile: montenegro, questions: statQuestions }
  const withItems = (id: string, mode: Attempt['mode'], items: Item[]): Attempt => ({
    ...make(id, 'full'),
    mode,
    items,
  })

  it('writes stats for full mini and mistakes attempts', async () => {
    const now = START + 600_000
    await createAttempt(withItems('f', 'full', [item('p0', 0), item('p1', 0)]))
    await createAttempt(withItems('m', 'mini', [item('m0', 0), item('k1', null)]))
    await createAttempt(withItems('x', 'mistakes', [item('k0', 0), item('p2', null)]))

    await finishAttempt('f', now, statDeps)
    await finishAttempt('m', now + 1, statDeps)
    await finishAttempt('x', now + 2, statDeps)

    const rows = Object.fromEntries((await db.stats.toArray()).map((r) => [r.question_id, r]))
    expect(Object.keys(rows).sort()).toEqual(['k0', 'k1', 'm0', 'p0', 'p1'])
    expect(rows.p0).toEqual({
      question_id: 'p0',
      seen: 1,
      correct: 1,
      wrong: 0,
      last_seen_at: now,
      correct_streak: 1,
      in_mistakes: false,
    })
    expect(rows.p1).toMatchObject({ seen: 1, correct: 0, wrong: 1, in_mistakes: true, last_seen_at: now })
    expect(rows.m0).toMatchObject({ seen: 1, correct: 1, last_seen_at: now + 1 })
    expect(rows.k1).toMatchObject({ seen: 1, wrong: 1, in_mistakes: true, last_seen_at: now + 1 })
    expect(rows.k0).toMatchObject({ seen: 1, correct: 1, last_seen_at: now + 2 })
    // the unanswered mistakes item p2 left no row
    expect(rows.p2).toBeUndefined()
  })

  it('applies stats once when finished twice', async () => {
    await createAttempt(withItems('a', 'full', [item('p0', 0)]))

    await finishAttempt('a', START + 1000, statDeps)
    await finishAttempt('a', START + 2000, statDeps)

    expect(await db.stats.get('p0')).toEqual({
      question_id: 'p0',
      seen: 1,
      correct: 1,
      wrong: 0,
      last_seen_at: START + 1000,
      correct_streak: 1,
      in_mistakes: false,
    })
  })

  it('leaves stats unchanged on discard', async () => {
    const before = makeStats('p0', { seen: 3, correct: 2, wrong: 1 })
    await db.stats.put(before)
    await createAttempt(withItems('a', 'full', [item('p0', 1), item('p1', 1)]))

    expect(await discardInProgress()).toBe(true)

    expect(await db.attempts.count()).toBe(0)
    expect(await db.stats.toArray()).toEqual([before])
  })

  it('rolls back result and stats together', async () => {
    await createAttempt(withItems('a', 'full', [item('p0', 0)]))

    await expect(
      finishAttempt('a', START + 1000, {
        ...statDeps,
        inTransaction: async () => {
          // stats are already written when the hook runs; failing here must undo them
          expect(await db.stats.count()).toBe(1)
          throw new Error('boom')
        },
      }),
    ).rejects.toThrow('boom')

    const saved = (await db.attempts.get('a'))!
    expect(saved.finished_at).toBeNull()
    expect(saved.result).toBeNull()
    expect(await db.stats.count()).toBe(0)
  })
})
