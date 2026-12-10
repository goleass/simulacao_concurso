import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { allotMini } from '../engine/assemble'
import { makeQuestion, montenegro, seededRng } from '../engine/fixtures'
import type { Question } from '../schemas/question'
import { startAttempt } from './startAttempt'

const NOW = 1_700_000_000_000

/** `perSubject` eligible questions for every subject, except overrides by subject id. */
const bank = (perSubject: number, counts: Record<string, number> = {}): Question[] =>
  montenegro.components.flatMap((c) =>
    Array.from({ length: counts[c.subject] ?? perSubject }, (_, i) =>
      makeQuestion({ id: `${c.subject}-${i}`, subject: c.subject }),
    ),
  )

const deps = (questions: Question[]) => ({
  profile: montenegro,
  questions,
  now: NOW,
  rng: seededRng(7),
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('startAttempt', () => {
  it('creates and saves full attempt before returning', async () => {
    const result = await startAttempt('full', undefined, deps(bank(12)))

    if ('error' in result) throw new Error(result.error)
    const saved = await db.attempts.get(result.id)
    expect(saved).toBeDefined()
    expect(saved!.mode).toBe('full')
    expect(saved!.profile_id).toBe('montenegro-2026-nutritionist')
    expect(saved!.started_at).toBe(NOW)
    expect(saved!.finished_at).toBeNull()
    expect(saved!.remaining_s).toBe(210 * 60)
    expect(saved!.current_index).toBe(0)
    expect(saved!.result).toBeNull()
    expect(saved!.warnings).toEqual([])
    expect(saved!.items).toHaveLength(40)
    expect(saved!.items.every((i) => i.response === null && !i.flagged)).toBe(true)
    expect(saved!.items.every((i) => [...i.option_order].sort().join() === '0,1,2,3')).toBe(true)
    expect(await db.attempts.count()).toBe(1)
  })

  it('keeps assemble shortage warnings on the attempt', async () => {
    const result = await startAttempt(
      'full',
      undefined,
      deps(bank(12, { municipal_law_montenegro: 2 })),
    )

    if ('error' in result) throw new Error(result.error)
    const saved = await db.attempts.get(result.id)
    expect(saved!.warnings).toEqual(['Faltam 3 questões de Legislação Municipal'])
    expect(saved!.items).toHaveLength(37)
    expect(result.warnings).toEqual(['Faltam 3 questões de Legislação Municipal'])
  })

  it('creates no attempt when assemble returns zero questions', async () => {
    const result = await startAttempt('full', undefined, deps([]))

    expect(result).toEqual({ error: 'Não há questões disponíveis para este perfil.' })
    expect(await db.attempts.count()).toBe(0)
  })

  it('creates mini attempt with chosen size', async () => {
    const result = await startAttempt('mini', 20, deps(bank(12)))

    if ('error' in result) throw new Error(result.error)
    const saved = await db.attempts.get(result.id)
    expect(saved!.mode).toBe('mini')
    expect(saved!.items).toHaveLength(20)
    expect(saved!.remaining_s).toBe(0)
    const perSubject = montenegro.components.map(
      (c) => saved!.items.filter((i) => i.question_id.startsWith(`${c.subject}-`)).length,
    )
    expect(perSubject).toEqual(allotMini(montenegro, 20))

    const ten = await startAttempt('mini', 10, deps(bank(12)))
    if ('error' in ten) throw new Error(ten.error)
    expect((await db.attempts.get(ten.id))!.items).toHaveLength(10)
  })

  it('replaces the in-progress attempt only after assemble succeeds', async () => {
    const old = await startAttempt('mini', 10, deps(bank(12)))
    if ('error' in old) throw new Error(old.error)

    const failed = await startAttempt('full', undefined, {
      ...deps([]),
      replaceInProgress: true,
    })
    expect(failed).toEqual({ error: 'Não há questões disponíveis para este perfil.' })
    expect((await db.attempts.toArray()).map((a) => a.id)).toEqual([old.id])

    const next = await startAttempt('full', undefined, {
      ...deps(bank(12)),
      replaceInProgress: true,
    })
    if ('error' in next) throw new Error(next.error)
    expect((await db.attempts.toArray()).map((a) => a.id)).toEqual([next.id])
  })

  it('keeps shortage warnings on a mini attempt', async () => {
    const result = await startAttempt('mini', 10, deps(bank(12, { portuguese: 0 })))

    if ('error' in result) throw new Error(result.error)
    const saved = await db.attempts.get(result.id)
    expect(saved!.mode).toBe('mini')
    expect(result.warnings).toEqual(['Falta 1 questão de Língua Portuguesa'])
    expect(saved!.warnings).toEqual(result.warnings)
  })

  it('creates no mini attempt when assemble returns zero questions', async () => {
    const result = await startAttempt('mini', 10, deps([]))

    expect(result).toEqual({ error: 'Não há questões disponíveis para este perfil.' })
    expect(await db.attempts.count()).toBe(0)
  })
})
