import { describe, expect, it } from 'vitest'
import {
  assembleFull,
  assembleMini,
  assembleMistakes,
  assemblePractice,
} from './assemble'
import { eligibleQuestions, isEligible } from './eligibility'
import { makeQuestion, makeStats, montenegro, seededRng } from './fixtures'
import type { SubjectId } from './types'

const bank = [
  makeQuestion({ id: 'p-official', subject: 'portuguese', status: 'official' }),
  makeQuestion({ id: 'p-reviewed', subject: 'portuguese', status: 'reviewed' }),
  makeQuestion({ id: 'p-draft', subject: 'portuguese', status: 'draft' }),
  makeQuestion({ id: 'p-voided', subject: 'portuguese', status: 'voided' }),
  makeQuestion({ id: 'c-official', subject: 'computing', status: 'official' }),
  makeQuestion({ id: 'c-reviewed', subject: 'computing', status: 'reviewed' }),
]

const ids = (qs: { id: string }[]) => qs.map((q) => q.id)

describe('eligibility', () => {
  it('ENG-01 only official or reviewed questions of the subject are eligible', () => {
    const settings = { officialOnly: false }
    expect(ids(eligibleQuestions(bank, 'portuguese', settings))).toEqual(['p-official', 'p-reviewed'])
    expect(ids(eligibleQuestions(bank, 'computing', settings))).toEqual(['c-official', 'c-reviewed'])
    expect(ids(eligibleQuestions(bank, 'logical_reasoning', settings))).toEqual([])
    expect(isEligible(bank[2], 'portuguese', settings)).toBe(false)
    expect(isEligible(bank[3], 'portuguese', settings)).toBe(false)
    expect(isEligible(bank[0], 'computing', settings)).toBe(false)
  })

  it('ENG-03 officialOnly keeps only official questions', () => {
    const settings = { officialOnly: true }
    expect(ids(eligibleQuestions(bank, 'portuguese', settings))).toEqual(['p-official'])
    expect(ids(eligibleQuestions(bank, 'computing', settings))).toEqual(['c-official'])
    expect(isEligible(bank[1], 'portuguese', settings)).toBe(false)

    // every selection function, over official and reviewed questions
    const subjects = montenegro.components.map((c) => c.subject) as SubjectId[]
    const mixed = subjects.flatMap((subject) => [
      ...Array.from({ length: 12 }, (_, i) =>
        makeQuestion({ id: `${subject}-off-${i}`, subject, status: 'official' }),
      ),
      ...Array.from({ length: 12 }, (_, i) =>
        makeQuestion({ id: `${subject}-rev-${i}`, subject, status: 'reviewed' }),
      ),
    ])
    const stats = Object.fromEntries(
      mixed.map((q) => [q.id, makeStats(q.id, { in_mistakes: true })]),
    )
    const rng = seededRng(11)
    const results = {
      full: assembleFull(montenegro, mixed, {}, settings, rng).items,
      mini: assembleMini(montenegro, 20, mixed, {}, settings, rng).items,
      practice: assemblePractice('portuguese', null, mixed, {}, settings, rng),
      mistakes: assembleMistakes(mixed, stats, settings, rng),
    }
    expect(results.full).toHaveLength(40)
    expect(results.mini).toHaveLength(20)
    expect(results.practice).toHaveLength(10)
    expect(results.mistakes).toHaveLength(10)
    for (const [name, items] of Object.entries(results)) {
      expect(
        items.filter((i) => i.question_id.includes('-rev-')),
        name,
      ).toEqual([])
    }
  })
})
