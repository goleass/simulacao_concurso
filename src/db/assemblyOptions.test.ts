import { beforeEach, describe, expect, it } from 'vitest'
import { makeQuestion, makeStats, montenegro, seededRng } from '../engine/fixtures'
import type { Question } from '../schemas/question'
import { startAttempt } from '../services/startAttempt'
import { startPractice } from '../study/practice'
import { getAssemblyOptions } from './assemblyOptions'
import { db } from './db'
import { updateSettings } from './settings'

/** Per subject: 12 `official` and 12 `reviewed` questions. */
const bank: Question[] = montenegro.components.flatMap((c) =>
  (['official', 'reviewed'] as const).flatMap((status) =>
    Array.from({ length: 12 }, (_, i) =>
      makeQuestion({ id: `${status}-${c.subject}-${i}`, subject: c.subject, status }),
    ),
  ),
)

const statuses = (ids: string[]) => [...new Set(ids.map((id) => id.split('-')[0]))].sort()

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('getAssemblyOptions', () => {
  it('reads the stored flag', async () => {
    expect(await getAssemblyOptions()).toEqual({ officialOnly: false })
    await updateSettings({ official_only: true })
    expect(await getAssemblyOptions()).toEqual({ officialOnly: true })
  })

  it('official only excludes reviewed questions', async () => {
    await updateSettings({ official_only: true })
    const full = await startAttempt('full', undefined, { questions: bank, rng: seededRng(1) })
    const mini = await startAttempt('mini', 20, { questions: bank, rng: seededRng(2) })
    for (const result of [full, mini]) {
      if ('error' in result) throw new Error(result.error)
      const attempt = (await db.attempts.get(result.id))!
      expect(attempt.items.length).toBeGreaterThan(0)
      expect(statuses(attempt.items.map((i) => i.question_id))).toEqual(['official'])
    }
  })

  it('official only reaches practice and mistakes assemblies', async () => {
    await updateSettings({ official_only: true })
    const practice = await startPractice('portuguese', null, { questions: bank, rng: seededRng(3) })
    if ('empty' in practice) throw new Error('practice is empty')
    const practiceItems = (await db.attempts.get(practice.id))!.items
    expect(practiceItems.length).toBeGreaterThan(0)
    expect(statuses(practiceItems.map((i) => i.question_id))).toEqual(['official'])

    await db.attempts.clear()
    await db.stats.bulkAdd(
      ['official-portuguese-0', 'reviewed-portuguese-0'].map((id) =>
        makeStats(id, { correct: 0, wrong: 1, correct_streak: 0, in_mistakes: true }),
      ),
    )
    const mistakes = await startAttempt('mistakes', undefined, { questions: bank, rng: seededRng(4) })
    if ('error' in mistakes) throw new Error(mistakes.error)
    expect((await db.attempts.get(mistakes.id))!.items.map((i) => i.question_id)).toEqual([
      'official-portuguese-0',
    ])
  })

  it('flag off keeps reviewed questions eligible', async () => {
    const result = await startAttempt('full', undefined, { questions: bank, rng: seededRng(1) })
    if ('error' in result) throw new Error(result.error)
    const attempt = (await db.attempts.get(result.id))!
    expect(statuses(attempt.items.map((i) => i.question_id))).toEqual(['official', 'reviewed'])
  })
})
