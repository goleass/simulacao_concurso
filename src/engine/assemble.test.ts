import { describe, expect, it } from 'vitest'
import { assembleFull, formatShortage } from './assemble'
import { makeQuestion, montenegro, seededRng } from './fixtures'
import type { SubjectId } from './types'

const subjects: SubjectId[] = [
  'portuguese',
  'municipal_law_montenegro',
  'specific_law',
  'computing',
  'logical_reasoning',
  'specific_knowledge',
]

/** `families` families per subject, each with two members. */
const bankWith = (families: Partial<Record<SubjectId, number>>) =>
  subjects.flatMap((subject) =>
    Array.from({ length: families[subject] ?? 0 }, (_, f) =>
      [0, 1].map((m) => makeQuestion({ id: `${subject}-${f}-${m}`, family: `${subject}-${f}`, subject })),
    ).flat(),
  )

const noStats = {}
const settings = { officialOnly: false }

describe('assemble', () => {
  it('ENG-04 full exam follows the profile distribution', () => {
    const bank = [
      ...bankWith({
        portuguese: 8,
        municipal_law_montenegro: 8,
        specific_law: 14,
        computing: 8,
        logical_reasoning: 8,
        specific_knowledge: 14,
      }),
      makeQuestion({ id: 'draft', family: 'draft', subject: 'portuguese', status: 'draft' }),
      makeQuestion({ id: 'voided', family: 'voided', subject: 'computing', status: 'voided' }),
    ]
    const { items, shortages } = assembleFull(montenegro, bank, noStats, settings, seededRng(3))
    expect(items).toHaveLength(40)
    expect(shortages).toEqual([])
    const subjectOf = (id: string) => bank.find((q) => q.id === id)!.subject
    const counts = subjects.map((s) => items.filter((i) => subjectOf(i.question_id) === s).length)
    expect(counts).toEqual([5, 5, 10, 5, 5, 10])
    expect(items.map((i) => subjectOf(i.question_id))).toEqual(
      subjects.flatMap((s, k) => Array(counts[k]).fill(s)),
    )
    const families = items.map((i) => bank.find((q) => q.id === i.question_id)!.family)
    expect(new Set(families).size).toBe(40)
    expect(items.map((i) => i.question_id)).not.toContain('draft')
    expect(items.map((i) => i.question_id)).not.toContain('voided')
  })

  it('ENG-08 shortage returns available items and missing count', () => {
    const bank = bankWith({
      portuguese: 8,
      municipal_law_montenegro: 2,
      specific_law: 14,
      computing: 0,
      logical_reasoning: 8,
      specific_knowledge: 14,
    })
    const { items, shortages } = assembleFull(montenegro, bank, noStats, settings, seededRng(5))
    const subjectOf = (id: string) => bank.find((q) => q.id === id)!.subject
    const count = (s: SubjectId) => items.filter((i) => subjectOf(i.question_id) === s).length
    expect(count('municipal_law_montenegro')).toBe(2)
    expect(count('computing')).toBe(0)
    expect(items).toHaveLength(35 - 3)
    expect(shortages).toEqual([
      { subject: 'municipal_law_montenegro', name: 'Legislação Municipal', missing: 3 },
      { subject: 'computing', name: 'Informática', missing: 5 },
    ])
  })

  it('ENG-09 shortage message in pt-BR singular and plural', () => {
    expect(formatShortage({ subject: 'municipal_law_montenegro', name: 'Legislação Municipal', missing: 3 })).toBe(
      'faltam 3 questões de Legislação Municipal',
    )
    expect(formatShortage({ subject: 'municipal_law_montenegro', name: 'Legislação Municipal', missing: 1 })).toBe(
      'falta 1 questão de Legislação Municipal',
    )
  })
})
