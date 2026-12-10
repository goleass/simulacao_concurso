import { beforeEach, describe, expect, it } from 'vitest'
import { db, defaultSettings, type Attempt } from '../db/db'
import { makeQuestion, makeStats, seededRng } from '../engine/fixtures'
import type { PercentScore } from '../engine/types'
import type { Question } from '../schemas/question'
import { answerPractice, endPractice, startPractice } from './practice'

const NOW = 1_800_000_000_000
const portuguese: Question[] = Array.from({ length: 12 }, (_, i) =>
  makeQuestion({ id: `pt-${i}`, subject: 'portuguese', topic: i < 6 ? 'syntax' : 'semantics', answer: 1 }),
)
const computing: Question[] = Array.from({ length: 4 }, (_, i) =>
  makeQuestion({ id: `co-${i}`, subject: 'computing', answer: 1 }),
)
const bank = [...portuguese, ...computing]

const start = (subject: 'portuguese' | 'computing', topic: string | null, questions = bank) =>
  startPractice(subject, topic, { questions, now: NOW, rng: seededRng(1) })

const startedAttempt = async (...args: Parameters<typeof start>): Promise<Attempt> => {
  const result = await start(...args)
  if (!('id' in result)) throw new Error('expected a session')
  return (await db.attempts.get(result.id))!
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.put({ ...defaultSettings })
})

describe('startPractice', () => {
  it('STD-02 session size is min of 10 and eligible', async () => {
    const big = await startedAttempt('portuguese', null)
    expect(big.mode).toBe('practice')
    expect(big.items).toHaveLength(10)
    await db.attempts.clear()

    const small = await startedAttempt('computing', null)
    expect(small.items).toHaveLength(4)
  })

  it('STD-02 session honors the chosen topic', async () => {
    const attempt = await startedAttempt('portuguese', 'semantics')
    const topics = attempt.items.map((i) => portuguese.find((q) => q.id === i.question_id)!.topic)
    expect(attempt.items).toHaveLength(6)
    expect(topics.every((t) => t === 'semantics')).toBe(true)
  })

  it('STD-03 practice excludes draft and voided', async () => {
    const mixed = [
      ...computing,
      makeQuestion({ id: 'co-draft', subject: 'computing', status: 'draft' }),
      makeQuestion({ id: 'co-voided', subject: 'computing', status: 'voided' }),
    ]
    const attempt = await startedAttempt('computing', null, mixed)
    expect(attempt.items.map((i) => i.question_id).sort()).toEqual(['co-0', 'co-1', 'co-2', 'co-3'])
  })

  it('STD-04 official-only setting keeps only official questions', async () => {
    await db.settings.put({ ...defaultSettings, official_only: true })
    const mixed = [
      makeQuestion({ id: 'co-off', subject: 'computing', status: 'official' }),
      makeQuestion({ id: 'co-rev', subject: 'computing', status: 'reviewed' }),
    ]
    const attempt = await startedAttempt('computing', null, mixed)
    expect(attempt.items.map((i) => i.question_id)).toEqual(['co-off'])
  })

  it('STD-05 empty filter returns empty and creates no attempt', async () => {
    const result = await start('computing', 'no_such_topic')
    expect(result).toEqual({ empty: true })
    expect(await db.attempts.count()).toBe(0)
  })

  it('STD-11 empty filter keeps the attempt in progress', async () => {
    const open = await startedAttempt('computing', null)

    const result = await startPractice('computing', 'no_such_topic', {
      questions: bank,
      replaceInProgress: true,
    })

    expect(result).toEqual({ empty: true })
    expect((await db.attempts.toArray()).map((a) => a.id)).toEqual([open.id])
  })

  it('STD-11 replacing deletes the old attempt and keeps only the new one', async () => {
    const open = await startedAttempt('computing', null)

    const result = await startPractice('portuguese', null, {
      questions: bank,
      replaceInProgress: true,
    })

    const ids = (await db.attempts.toArray()).map((a) => a.id)
    expect(ids).toEqual(['id' in result ? result.id : ''])
    expect(ids).not.toContain(open.id)
  })
})

describe('answerPractice', () => {
  it('STD-07 answer writes stats before next', async () => {
    const attempt = await startedAttempt('computing', null)
    const first = attempt.items[0].question_id

    await answerPractice(attempt.id, 0, 2, { questions: bank, now: NOW + 5 })

    expect(await db.stats.get(first)).toEqual({
      question_id: first,
      seen: 1,
      correct: 0,
      wrong: 1,
      last_seen_at: NOW + 5,
      correct_streak: 0,
      in_mistakes: true,
    })
    expect((await db.attempts.get(attempt.id))!.items[0].response).toBe(2)
  })

  it('STD-07 a correct answer adds to the previous stats', async () => {
    const attempt = await startedAttempt('computing', null)
    const first = attempt.items[0].question_id
    await db.stats.put(makeStats(first, { seen: 3, correct: 2, wrong: 1, correct_streak: 0, in_mistakes: false }))

    await answerPractice(attempt.id, 0, 1, { questions: bank, now: NOW + 5 })

    expect(await db.stats.get(first)).toMatchObject({
      seen: 4,
      correct: 3,
      wrong: 1,
      correct_streak: 1,
      last_seen_at: NOW + 5,
    })
  })

  it('STD-07 answering the same item twice keeps the first answer and counts once', async () => {
    const attempt = await startedAttempt('computing', null)
    const first = attempt.items[0].question_id

    await answerPractice(attempt.id, 0, 2, { questions: bank })
    await answerPractice(attempt.id, 0, 1, { questions: bank })

    expect((await db.attempts.get(attempt.id))!.items[0].response).toBe(2)
    expect((await db.stats.get(first))!.seen).toBe(1)
  })
})

describe('endPractice', () => {
  it('STD-10 unanswered items leave no stats and no mistakes entry', async () => {
    const attempt = await startedAttempt('computing', null)
    const [a, b, c, d] = attempt.items.map((i) => i.question_id)
    await answerPractice(attempt.id, 0, 2, { questions: bank })
    await answerPractice(attempt.id, 1, 1, { questions: bank })

    const summary = await endPractice(attempt.id, { questions: bank, now: NOW + 9 })

    expect(summary).toEqual({ answered: 2, correct: 1 })
    expect((await db.stats.toArray()).map((s) => s.question_id).sort()).toEqual([a, b].sort())
    expect(await db.stats.get(c)).toBeUndefined()
    expect(await db.stats.get(d)).toBeUndefined()
    expect((await db.stats.filter((s) => s.in_mistakes).toArray()).map((s) => s.question_id)).toEqual([a])
    const saved = (await db.attempts.get(attempt.id))!
    expect(saved.finished_at).toBe(NOW + 9)
    expect((saved.result as PercentScore).overall).toMatchObject({ correct: 1, total: 2 })
  })

  it('STD-08 end counts a voided question as correct and is idempotent', async () => {
    const withVoided = [makeQuestion({ id: 'v', subject: 'computing', status: 'voided', answer: 1 })]
    const attempt: Attempt = {
      id: 'v-attempt',
      profile_id: 'montenegro-2026-nutritionist',
      mode: 'practice',
      started_at: NOW,
      finished_at: null,
      remaining_s: 0,
      items: [{ question_id: 'v', option_order: [0, 1, 2, 3], response: null, flagged: false }],
      current_index: 0,
      warnings: [],
      result: null,
    }
    await db.attempts.add(attempt)
    await answerPractice('v-attempt', 0, 3, { questions: withVoided })

    expect(await endPractice('v-attempt', { questions: withVoided })).toEqual({ answered: 1, correct: 1 })
    expect(await endPractice('v-attempt', { questions: withVoided })).toEqual({ answered: 1, correct: 1 })
    expect((await db.stats.get('v'))!.seen).toBe(1)
  })

  it('STD-08 ending with nothing answered gives zero and zero', async () => {
    const attempt = await startedAttempt('computing', null)

    expect(await endPractice(attempt.id, { questions: bank })).toEqual({ answered: 0, correct: 0 })
    expect(await db.stats.count()).toBe(0)
  })
})

describe('resume', () => {
  it('STD-12 resume keeps questions, option order and answers', async () => {
    const attempt = await startedAttempt('portuguese', null)
    await answerPractice(attempt.id, 0, 3, { questions: bank })
    await answerPractice(attempt.id, 1, 1, { questions: bank })

    const reloaded = (await db.attempts.get(attempt.id))!

    expect(reloaded.finished_at).toBeNull()
    expect(reloaded.items.map((i) => i.question_id)).toEqual(attempt.items.map((i) => i.question_id))
    expect(reloaded.items.map((i) => i.option_order)).toEqual(attempt.items.map((i) => i.option_order))
    expect(reloaded.items.slice(0, 3).map((i) => i.response)).toEqual([3, 1, null])
  })
})
