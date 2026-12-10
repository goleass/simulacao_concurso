import { beforeEach, describe, expect, it } from 'vitest'
import {
  createAttempt,
  discardInProgress,
  getAttempt,
  getInProgress,
  saveCurrentIndex,
  toggleFlag,
} from './attempts'
import { db, type Attempt } from './db'

const make = (id: string, overrides: Partial<Attempt> = {}): Attempt => ({
  id,
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: 1_700_000_000_000,
  finished_at: null,
  remaining_s: 0,
  items: [
    { question_id: 'q1', option_order: [0, 1, 2, 3], response: null, flagged: false },
    { question_id: 'q2', option_order: [3, 2, 1, 0], response: null, flagged: false },
  ],
  current_index: 0,
  warnings: [],
  result: null,
  ...overrides,
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('attempts repo', () => {
  it('discard deletes in-progress attempt and leaves stats and finished attempts', async () => {
    const stat = {
      question_id: 'q1',
      seen: 2,
      correct: 1,
      wrong: 1,
      last_seen_at: 5,
      correct_streak: 1,
      in_mistakes: true,
    }
    const review = { question_id: 'q1', decision: 'approve' as const, comment: 'ok', date: '2026-12-09' }
    const finished = make('done', { finished_at: 1_700_000_100_000 })
    await createAttempt(make('open'))
    await createAttempt(finished)
    await db.stats.put(stat)
    await db.reviews.put(review)

    await discardInProgress()

    expect(await getAttempt('open')).toBeUndefined()
    expect(await getAttempt('done')).toEqual(finished)
    expect(await db.stats.toArray()).toEqual([stat])
    expect(await db.reviews.toArray()).toEqual([review])
  })

  it('getInProgress and discardInProgress guard every mode', async () => {
    expect(await getInProgress()).toBeUndefined()
    expect(await discardInProgress()).toBe(false)

    await createAttempt(make('done', { finished_at: 1_700_000_100_000 }))
    expect(await getInProgress()).toBeUndefined()

    const open = make('open', { mode: 'full' })
    await createAttempt(open)
    expect(await getInProgress()).toEqual(open)

    expect(await discardInProgress()).toBe(true)
    expect(await getInProgress()).toBeUndefined()
    expect(await db.attempts.count()).toBe(1)
  })

  it('toggleFlag saves flagged', async () => {
    await createAttempt(make('a'))

    await toggleFlag('a', 1)
    expect((await getAttempt('a'))!.items.map((i) => i.flagged)).toEqual([false, true])

    await toggleFlag('a', 1)
    expect((await getAttempt('a'))!.items.map((i) => i.flagged)).toEqual([false, false])
  })

  it('saveCurrentIndex persists', async () => {
    await createAttempt(make('a'))

    await saveCurrentIndex('a', 1)

    expect((await getAttempt('a'))!.current_index).toBe(1)
  })
})
