import { describe, expect, it } from 'vitest'
import {
  allotMini,
  assembleFull,
  assembleMini,
  assembleMistakes,
  assemblePractice,
  formatShortage,
} from './assemble'
import { makeQuestion, makeStats, montenegro, seededRng } from './fixtures'
import type { SubjectId } from './types'
import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'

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
    // quarter points: weights 3/1.5/15.75/19.25/3 tie on remainder for components 1, 3 and 5; profile order wins
    expect(
      allotMini(
        withComponents([
          ['portuguese', 2, 1.5],
          ['computing', 3, 0.5],
          ['specific_law', 7, 2.25],
          ['specific_knowledge', 7, 2.75],
          ['logical_reasoning', 6, 0.5],
        ]),
        20,
      ),
    ).toEqual([2, 1, 7, 9, 1])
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
    // priority and last-seen rules hold for mini: never seen, then mistakes, then oldest seen
    const subjectOf = (id: string) => bank.find((q) => q.id === id)!.subject
    const pickedIn = (list: typeof items, subject: SubjectId) =>
      list.map((i) => i.question_id).filter((id) => subjectOf(id) === subject)
    const priorityStats = Object.fromEntries(
      [
        // portuguese (2 of 4 families): -0 never seen, -1 mistakes, -2 oldest, -3 recent
        ['portuguese-1-0', { in_mistakes: true, last_seen_at: 5 }],
        ['portuguese-2-0', { last_seen_at: 10 }],
        ['portuguese-2-1', { last_seen_at: 11 }],
        ['portuguese-3-0', { last_seen_at: 1000 }],
        ['portuguese-3-1', { last_seen_at: 1001 }],
        // municipal (2 of 4): mistakes family and the oldest one win
        ['municipal_law_montenegro-0-0', { last_seen_at: 30 }],
        ['municipal_law_montenegro-0-1', { last_seen_at: 31 }],
        ['municipal_law_montenegro-1-0', { last_seen_at: 20 }],
        ['municipal_law_montenegro-1-1', { last_seen_at: 21 }],
        ['municipal_law_montenegro-2-0', { in_mistakes: true, last_seen_at: 900 }],
        ['municipal_law_montenegro-3-0', { last_seen_at: 40 }],
        ['municipal_law_montenegro-3-1', { last_seen_at: 41 }],
        // logical reasoning (1 of 3): a mistake beats an older seen family
        ['logical_reasoning-0-0', { last_seen_at: 1 }],
        ['logical_reasoning-0-1', { last_seen_at: 2 }],
        ['logical_reasoning-1-0', { in_mistakes: true, last_seen_at: 500 }],
        ['logical_reasoning-2-0', { last_seen_at: 3 }],
        ['logical_reasoning-2-1', { last_seen_at: 4 }],
      ].map(([id, o]) => [id as string, makeStats(id as string, o as object)]),
    )
    const prioritized = assembleMini(
      montenegro,
      20,
      bank,
      priorityStats,
      settings,
      seededRng(9),
    ).items
    const portuguese = pickedIn(prioritized, 'portuguese')
    // portuguese-0 never seen and portuguese-1 in mistakes; portuguese-1-0 is its last seen member
    expect(portuguese.map((id) => id.split('-').slice(0, 2).join('-')).sort()).toEqual([
      'portuguese-0',
      'portuguese-1',
    ])
    expect(portuguese).not.toContain('portuguese-1-0')
    expect(
      pickedIn(prioritized, 'municipal_law_montenegro')
        .map((id) => id.slice(0, -2))
        .sort(),
    ).toEqual(['municipal_law_montenegro-1', 'municipal_law_montenegro-2'])
    expect(pickedIn(prioritized, 'logical_reasoning')).toEqual(['logical_reasoning-1-1'])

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

describe('subjects outside the profile', () => {
  const extras: SubjectId[] = ['general_knowledge', 'other_municipal_law']
  const extraBank = extras.flatMap((subject) =>
    Array.from({ length: 30 }, (_, f) =>
      makeQuestion({ id: `${subject}-${f}`, family: `${subject}-${f}`, subject }),
    ),
  )
  const profileBank = bankWith({
    portuguese: 8,
    municipal_law_montenegro: 8,
    specific_law: 14,
    computing: 8,
    logical_reasoning: 8,
    specific_knowledge: 14,
  })
  const bank = [...extraBank, ...profileBank]
  const isExtra = (id: string) => extraBank.some((q) => q.id === id)

  it('AD-006 a full exam under the Montenegro profile never draws general_knowledge or other_municipal_law', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const { items } = assembleFull(montenegro, bank, noStats, settings, seededRng(seed))
      expect(items).toHaveLength(40)
      expect(items.filter((i) => isExtra(i.question_id))).toEqual([])
    }
  })

  it('AD-006 a mini exam of 10 or 20 never draws general_knowledge or other_municipal_law', () => {
    for (const size of [10, 20] as const) {
      for (const seed of [1, 2, 3]) {
        const { items } = assembleMini(montenegro, size, bank, noStats, settings, seededRng(seed))
        expect(items).toHaveLength(size)
        expect(items.filter((i) => isExtra(i.question_id))).toEqual([])
      }
    }
  })

  it('AD-006 a bank holding only such questions yields a full exam with every slot missing', () => {
    const { items } = assembleFull(montenegro, extraBank, noStats, settings, seededRng(1))
    expect(items).toEqual([])
  })
})

describe('practice and mistakes', () => {
  const settings = { officialOnly: false }
  const family = (n: number, overrides: Partial<Question>) =>
    Array.from({ length: n }, (_, i) =>
      makeQuestion({
        id: `${overrides.subject ?? 'portuguese'}-${overrides.topic ?? 't'}-${i}`,
        ...overrides,
      }),
    )
  const idsOf = (items: { question_id: string }[]) => items.map((i) => i.question_id)

  it('ENG-34 practice returns up to 10 of the subject and topic', () => {
    const bank = [
      ...family(15, { subject: 'portuguese', topic: 'topic_a' }),
      ...family(8, { subject: 'portuguese', topic: 'topic_b' }),
      ...family(8, { subject: 'computing', topic: 'topic_a' }),
    ]
    const byId = (id: string) => bank.find((q) => q.id === id)!

    const withTopic = assemblePractice('portuguese', 'topic_a', bank, {}, settings, seededRng(1))
    expect(withTopic).toHaveLength(10)
    expect(new Set(idsOf(withTopic)).size).toBe(10)
    for (const id of idsOf(withTopic)) {
      expect(byId(id).subject).toBe('portuguese')
      expect(byId(id).topic).toBe('topic_a')
    }

    const withoutTopic = assemblePractice('portuguese', null, bank, {}, settings, seededRng(2))
    expect(withoutTopic).toHaveLength(10)
    for (const id of idsOf(withoutTopic)) expect(byId(id).subject).toBe('portuguese')
    expect(idsOf(withoutTopic).some((id) => byId(id).topic === 'topic_b')).toBe(true)

    const few = assemblePractice(
      'computing',
      'topic_a',
      bank.slice(0, 18),
      {},
      settings,
      seededRng(3),
    )
    expect(few).toHaveLength(0)
    expect(assemblePractice('computing', null, bank, {}, settings, seededRng(3))).toHaveLength(8)

    // family and priority rules: 15 two-member families, 10 slots
    const members = (n: number) => [0, 1].map((m) => `pf${n}-${m}`)
    const families = Array.from({ length: 15 }, (_, n) =>
      members(n).map((id) => makeQuestion({ id, family: `pf${n}`, topic: 'topic_p' })),
    ).flat()
    const stats = Object.fromEntries(
      [
        // pf5-pf7 in mistakes, pf8-pf14 seen with growing last_seen_at (pf8, pf9 oldest)
        ...[5, 6, 7].map((n) => [`pf${n}-0`, { in_mistakes: true, last_seen_at: 500 + n }]),
        ...[8, 9, 10, 11, 12, 13, 14].map((n) => [`pf${n}-0`, { last_seen_at: n }]),
      ].map(([id, o]) => [id as string, makeStats(id as string, o as object)]),
    )
    const picked = idsOf(
      assemblePractice('portuguese', 'topic_p', families, stats, settings, seededRng(7)),
    )
    // never seen (pf0-pf4), then mistakes (pf5-pf7), then the two oldest (pf8, pf9)
    expect(picked.map((id) => id.split('-')[0]).sort()).toEqual(
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `pf${n}`).sort(),
    )
    // a seen family never returns its last seen member
    for (const id of picked.filter((id) => Number(id.slice(2).split('-')[0]) >= 5)) {
      expect(id.endsWith('-1')).toBe(true)
    }
  })

  it('ENG-35 mistakes returns in-mistakes questions one per family', () => {
    const bank = [
      ...family(4, { subject: 'portuguese', topic: 'a' }),
      ...family(4, { subject: 'computing', topic: 'b' }),
    ]
    const stats = Object.fromEntries(
      ['portuguese-a-0', 'computing-b-1', 'computing-b-2'].map((id) => [
        id,
        makeStats(id, { in_mistakes: true }),
      ]),
    )
    const three = assembleMistakes(bank, stats, settings, seededRng(4))
    expect(idsOf(three).sort()).toEqual(['computing-b-1', 'computing-b-2', 'portuguese-a-0'])

    const sameFamily = [
      makeQuestion({ id: 'x1', family: 'fam' }),
      makeQuestion({ id: 'x2', family: 'fam' }),
    ]
    const both = assembleMistakes(
      sameFamily,
      { x1: makeStats('x1', { in_mistakes: true }), x2: makeStats('x2', { in_mistakes: true }) },
      settings,
      seededRng(5),
    )
    expect(both).toHaveLength(1)

    const many = Array.from({ length: 14 }, (_, i) => makeQuestion({ id: `m${i}` }))
    const manyStats = Object.fromEntries(
      many.map((q) => [q.id, makeStats(q.id, { in_mistakes: true })]),
    )
    expect(assembleMistakes(many, manyStats, settings, seededRng(6))).toHaveLength(10)
  })

  it('ENG-36 empty list when nothing is eligible', () => {
    expect(assemblePractice('portuguese', null, [], {}, settings, seededRng(1))).toEqual([])
    expect(assembleMistakes([], {}, settings, seededRng(1))).toEqual([])
    const bank = family(3, { subject: 'portuguese', topic: 'a' })
    expect(assemblePractice('portuguese', 'other', bank, {}, settings, seededRng(1))).toEqual([])
    expect(assemblePractice('computing', null, bank, {}, settings, seededRng(1))).toEqual([])
    expect(assembleMistakes(bank, {}, settings, seededRng(1))).toEqual([])
  })

  it('ENG-02 no selection function returns draft or voided questions', () => {
    const ok = subjects.flatMap((subject) => [
      makeQuestion({ id: `${subject}-ok`, family: `${subject}-ok`, subject }),
    ])
    const bad = subjects.flatMap((subject) => [
      makeQuestion({
        id: `${subject}-draft`,
        family: `${subject}-draft`,
        subject,
        status: 'draft',
      }),
      makeQuestion({ id: `${subject}-void`, family: `${subject}-void`, subject, status: 'voided' }),
    ])
    const bank = [...ok, ...bad]
    // every question was seen and is in the notebook, so only status can exclude the bad ones
    const stats = Object.fromEntries(
      bank.map((q) => [q.id, makeStats(q.id, { in_mistakes: true })]),
    )
    const rng = seededRng(8)
    const results = {
      full: assembleFull(montenegro, bank, stats, settings, rng).items,
      mini: assembleMini(montenegro, 20, bank, stats, settings, rng).items,
      practice: assemblePractice('portuguese', null, bank, stats, settings, rng),
      mistakes: assembleMistakes(bank, stats, settings, rng),
    }
    for (const [name, items] of Object.entries(results)) {
      expect(
        idsOf(items).filter((id) => /-(draft|void)$/.test(id)),
        name,
      ).toEqual([])
    }
    expect(results.full).toHaveLength(6)
    expect(results.practice).toHaveLength(1)
    expect(results.mistakes).toHaveLength(6)
  })
})
