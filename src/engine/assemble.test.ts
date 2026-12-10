import { describe, expect, it } from 'vitest'
import { allotMini, assembleFull, assembleMini, formatShortage } from './assemble'
import { makeQuestion, montenegro, seededRng } from './fixtures'
import type { SubjectId } from './types'
import type { Profile } from '../schemas/profile'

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
      [0, 1].map((m) =>
        makeQuestion({
          id: `${subject}-${f}-${m}`,
          family: `${subject}-${f}`,
          subject,
        }),
      ),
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
      makeQuestion({
        id: 'draft',
        family: 'draft',
        subject: 'portuguese',
        status: 'draft',
      }),
      makeQuestion({
        id: 'voided',
        family: 'voided',
        subject: 'computing',
        status: 'voided',
      }),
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
      {
        subject: 'municipal_law_montenegro',
        name: 'Legislação Municipal',
        missing: 3,
      },
      { subject: 'computing', name: 'Informática', missing: 5 },
    ])
  })

  it('ENG-09 shortage message in pt-BR singular and plural', () => {
    expect(
      formatShortage({
        subject: 'municipal_law_montenegro',
        name: 'Legislação Municipal',
        missing: 3,
      }),
    ).toBe('faltam 3 questões de Legislação Municipal')
    expect(
      formatShortage({
        subject: 'municipal_law_montenegro',
        name: 'Legislação Municipal',
        missing: 1,
      }),
    ).toBe('falta 1 questão de Legislação Municipal')
  })

  const withComponents = (components: [SubjectId, number, number][]): Profile => ({
    ...montenegro,
    components: components.map(([subject, questions, points]) => ({
      subject,
      name: subject,
      questions,
      points,
      min_correct: 0,
    })),
  })

  it('ENG-27 mini allotment by points with largest remainder', () => {
    // weights 3 and 1: quotas 7.5 and 2.5, floors 7 and 2, one left, tied remainder goes to the first component
    expect(
      allotMini(
        withComponents([
          ['portuguese', 3, 1],
          ['computing', 1, 1],
        ]),
        10,
      ),
    ).toEqual([8, 2])
    // same weights, reversed profile order: the tie follows profile order, not subject names
    expect(
      allotMini(
        withComponents([
          ['computing', 1, 1],
          ['portuguese', 3, 1],
        ]),
        10,
      ),
    ).toEqual([3, 7])
    // three equal weights: quotas 3.33 each, the single leftover goes to the first in profile order
    expect(
      allotMini(
        withComponents([
          ['logical_reasoning', 1, 2],
          ['portuguese', 1, 2],
          ['computing', 1, 2],
        ]),
        10,
      ),
    ).toEqual([4, 3, 3])
    // weights 1/1/2: quotas 2.5/2.5/5 for size 10 -> floors 2/2/5, leftover to the first tied remainder
    expect(
      allotMini(
        withComponents([
          ['portuguese', 1, 1],
          ['computing', 1, 1],
          ['specific_law', 1, 2],
        ]),
        10,
      ),
    ).toEqual([3, 2, 5])
    // weights 1/3/1 -> quotas 4/12/4 exact, no leftover
    expect(
      allotMini(
        withComponents([
          ['portuguese', 1, 1],
          ['computing', 1, 3],
          ['specific_law', 1, 1],
        ]),
        20,
      ),
    ).toEqual([4, 12, 4])
  })

  it('ENG-28 mini of 10 for Montenegro', () => {
    // profile order: portuguese, municipal, specific_law, computing, logical, specific_knowledge
    expect(allotMini(montenegro, 10)).toEqual([1, 1, 2, 1, 0, 5])
  })

  it('ENG-29 mini of 20 for Montenegro', () => {
    expect(allotMini(montenegro, 20)).toEqual([2, 2, 4, 1, 1, 10])
  })

  it('ENG-30 invalid mini size throws', () => {
    for (const size of [0, 15, 40]) {
      expect(() => allotMini(montenegro, size)).toThrow()
      expect(() => assembleMini(montenegro, size, [], noStats, settings, seededRng(1))).toThrow()
    }
  })

  it('ENG-31 mini exam keeps full exam invariants', () => {
    const bank = [
      ...bankWith({
        portuguese: 4,
        municipal_law_montenegro: 4,
        specific_law: 6,
        computing: 3,
        logical_reasoning: 3,
        specific_knowledge: 12,
      }),
      makeQuestion({
        id: 'draft',
        family: 'draft',
        subject: 'specific_knowledge',
        status: 'draft',
      }),
      makeQuestion({
        id: 'voided',
        family: 'voided',
        subject: 'portuguese',
        status: 'voided',
      }),
    ]
    const { items, shortages } = assembleMini(montenegro, 20, bank, noStats, settings, seededRng(9))
    expect(shortages).toEqual([])
    expect(items).toHaveLength(20)
    const byId = (id: string) => bank.find((q) => q.id === id)!
    expect(items.map((i) => byId(i.question_id).subject)).toEqual(
      subjects.flatMap((s, k) => Array([2, 2, 4, 1, 1, 10][k]).fill(s)),
    )
    expect(new Set(items.map((i) => byId(i.question_id).family)).size).toBe(20)
    expect(items.map((i) => byId(i.question_id).status)).not.toContain('draft')
    expect(items.map((i) => byId(i.question_id).status)).not.toContain('voided')
    for (const item of items) expect([...item.option_order].sort()).toEqual([0, 1, 2, 3])
    // shortage reported like the full exam: 1 municipal family but 2 allotted
    const sparse = bankWith({
      portuguese: 4,
      municipal_law_montenegro: 1,
      specific_law: 6,
      computing: 3,
      logical_reasoning: 3,
      specific_knowledge: 12,
    })
    expect(assembleMini(montenegro, 20, sparse, noStats, settings, seededRng(9)).shortages).toEqual(
      [
        {
          subject: 'municipal_law_montenegro',
          name: 'Legislação Municipal',
          missing: 1,
        },
      ],
    )
  })
})
