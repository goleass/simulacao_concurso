import { describe, expect, it } from 'vitest'
import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import { makeQuestion, montenegro } from './fixtures'
import { formatPoints, scorePercent, scoreFull } from './score'
import type { Item } from './types'

const bank: Question[] = montenegro.components.flatMap((c) =>
  Array.from({ length: c.questions }, (_, i) =>
    makeQuestion({ id: `${c.subject}-${i}`, subject: c.subject, answer: 0 }),
  ),
)

const item = (question_id: string, response: number | null): Item => ({
  question_id,
  option_order: [0, 1, 2, 3],
  response,
  flagged: false,
})

/** Full exam where component k gets `correct[k]` right; the rest get `wrongResponse`. */
const exam = (correct: number[], wrongResponse: number | null = 1): Item[] =>
  montenegro.components.flatMap((c, k) =>
    Array.from({ length: c.questions }, (_, i) =>
      item(`${c.subject}-${i}`, i < correct[k] ? 0 : wrongResponse),
    ),
  )

// component order: portuguese, municipal, specific_law, computing, logical, specific_knowledge
describe('score', () => {
  it('ENG-18 weighted points per component and total', () => {
    const score = scoreFull(montenegro, exam([3, 3, 5, 2, 2, 8]), bank)
    expect(score.components).toEqual([
      { subject: 'portuguese', name: 'Língua Portuguesa', correct: 3, min_correct: 1, points: 4.5 },
      {
        subject: 'municipal_law_montenegro',
        name: 'Legislação Municipal',
        correct: 3,
        min_correct: 1,
        points: 4.5,
      },
      {
        subject: 'specific_law',
        name: 'Legislação Específica',
        correct: 5,
        min_correct: 1,
        points: 8.75,
      },
      { subject: 'computing', name: 'Informática', correct: 2, min_correct: 1, points: 1.5 },
      {
        subject: 'logical_reasoning',
        name: 'Raciocínio Lógico',
        correct: 2,
        min_correct: 1,
        points: 1.5,
      },
      {
        subject: 'specific_knowledge',
        name: 'Conhecimentos Específicos',
        correct: 8,
        min_correct: 5,
        points: 32,
      },
    ])
    expect(score.total).toBe(52.75)
  })

  it('ENG-19 blank counts as wrong without penalty', () => {
    const wrong = scoreFull(montenegro, exam([3, 3, 5, 2, 2, 8], 1), bank)
    const blank = scoreFull(montenegro, exam([3, 3, 5, 2, 2, 8], null), bank)
    expect(blank).toEqual(wrong)
    expect(blank.total).toBe(52.75)
    expect(scoreFull(montenegro, exam([0, 0, 0, 0, 0, 0], null), bank).total).toBe(0)
  })

  it('ENG-20 approved when total and every minimum are met', () => {
    const score = scoreFull(montenegro, exam([3, 3, 5, 2, 2, 8]), bank)
    expect(score.status).toBe('approved')
    expect(score.reasons).toEqual([])
    // boundary: a total exactly equal to the minimum is approved, a quarter point less is not
    const edge = scoreFull(montenegro, exam([1, 1, 10, 5, 5, 5]), bank)
    expect(edge.total).toBe(1.5 + 1.5 + 17.5 + 3.75 + 3.75 + 20)
    const exactMinimum: Profile = { ...montenegro, min_total_points: edge.total }
    expect(scoreFull(exactMinimum, exam([1, 1, 10, 5, 5, 5]), bank).status).toBe('approved')
    const above: Profile = { ...montenegro, min_total_points: edge.total + 0.25 }
    expect(scoreFull(above, exam([1, 1, 10, 5, 5, 5]), bank).status).toBe('eliminated')
    // non-dyadic points: 0.3 + 0.6 is 0.8999999999999999 in floats but exactly the 0.9 minimum
    const decimals: Profile = {
      ...montenegro,
      min_total_points: 0.9,
      components: [
        { ...montenegro.components[0], questions: 1, points: 0.3, min_correct: 0 },
        { ...montenegro.components[1], questions: 1, points: 0.6, min_correct: 0 },
      ],
    }
    const decimalBank = [
      makeQuestion({ id: 'd0', subject: decimals.components[0].subject, answer: 0 }),
      makeQuestion({ id: 'd1', subject: decimals.components[1].subject, answer: 0 }),
    ]
    const decimalScore = scoreFull(decimals, [item('d0', 0), item('d1', 0)], decimalBank)
    expect(decimalScore.total).toBe(0.9)
    expect(decimalScore.status).toBe('approved')
    expect(decimalScore.reasons).toEqual([])
  })

  it('ENG-21 eliminated by a component minimum', () => {
    const score = scoreFull(montenegro, exam([5, 5, 10, 5, 5, 4]), bank)
    expect(score.total).toBe(56)
    expect(score.status).toBe('eliminated')
    expect(score.reasons).toEqual(['Conhecimentos Específicos: 4 acertos, mínimo 5'])
  })

  it('ENG-22 eliminated by total with pt-BR numbers', () => {
    // 3 pt (4.5) + 2 mun (3) + 4 law (7) + 3 comp (2.25) + 2 rl (1.5) + 5 ce (20) = 38.25
    const score = scoreFull(montenegro, exam([3, 2, 4, 3, 2, 5]), bank)
    expect(score.total).toBe(38.25)
    expect(score.status).toBe('eliminated')
    expect(score.reasons).toEqual(['Total 38,25, mínimo 40'])
    expect(formatPoints(38.25, 2)).toBe('38,25')
    expect(formatPoints(40)).toBe('40')
    expect(formatPoints(40, 2)).toBe('40,00')
    expect(formatPoints(38.5)).toBe('38,5')
  })

  it('ENG-23 every elimination reason in order', () => {
    const score = scoreFull(montenegro, exam([0, 1, 1, 0, 1, 4]), bank)
    expect(score.total).toBe(1.5 + 1.75 + 0.75 + 16)
    expect(score.reasons).toEqual([
      'Língua Portuguesa: 0 acertos, mínimo 1',
      'Informática: 0 acertos, mínimo 1',
      'Conhecimentos Específicos: 4 acertos, mínimo 5',
      'Total 20,00, mínimo 40',
    ])
  })

  it('ENG-24 voided question counts as correct', () => {
    const voided = bank.map((q) =>
      q.id === 'portuguese-4' ? { ...q, status: 'voided' as const } : q,
    )
    const items = exam([0, 0, 0, 0, 0, 0], null)
    const score = scoreFull(montenegro, items, voided)
    expect(score.components[0].correct).toBe(1)
    expect(score.components[0].points).toBe(1.5)
    expect(score.total).toBe(1.5)
    expect(scoreFull(montenegro, items, bank).total).toBe(0)
  })

  it('ENG-25 missing question counts as blank', () => {
    const items = exam([5, 5, 10, 5, 5, 10])
    const withoutOne = bank.filter((q) => q.id !== 'computing-0')
    const score = scoreFull(montenegro, items, withoutOne)
    expect(score.missing).toEqual(['computing-0'])
    expect(score.components[3].correct).toBe(4)
    expect(score.total).toBe(80 - 0.75)
    expect(scoreFull(montenegro, items, bank).missing).toEqual([])
  })

  it('ENG-26 singular acerto', () => {
    const strict: Profile = {
      ...montenegro,
      components: montenegro.components.map((c) =>
        c.subject === 'portuguese' ? { ...c, min_correct: 2 } : c,
      ),
    }
    const score = scoreFull(strict, exam([1, 5, 10, 5, 5, 10]), bank)
    expect(score.reasons).toEqual(['Língua Portuguesa: 1 acerto, mínimo 2'])
  })
})

describe('score percent', () => {
  const pick = (subject: string, n: number) => bank.filter((q) => q.subject === subject).slice(0, n)

  it('ENG-32 percent per subject and overall', () => {
    // portuguese: 4 of 5 correct; computing: 3 of 5 correct -> 7 of 10
    const questions = [...pick('portuguese', 5), ...pick('computing', 5)]
    const items = questions.map((q, i) =>
      item(q.id, i % 5 < (q.subject === 'portuguese' ? 4 : 3) ? 0 : null),
    )
    const score = scorePercent(items, bank)
    expect(score).toEqual({
      subjects: {
        portuguese: { correct: 4, total: 5, percent: 80 },
        computing: { correct: 3, total: 5, percent: 60 },
      },
      overall: { correct: 7, total: 10, percent: 70 },
    })
    expect('status' in score).toBe(false)
    expect('total' in score).toBe(false)
    // rounding: 1/3 -> 33, 2/3 -> 67, 1/8 = 12.5 -> 13
    const third = scorePercent(
      [item('portuguese-0', 0), item('portuguese-1', 1), item('portuguese-2', 1)],
      bank,
    )
    expect(third.overall.percent).toBe(33)
    const twoThirds = scorePercent(
      [item('portuguese-0', 0), item('portuguese-1', 0), item('portuguese-2', 1)],
      bank,
    )
    expect(twoThirds.overall.percent).toBe(67)
    const eighth = scorePercent(
      pick('specific_knowledge', 8).map((q, i) => item(q.id, i === 0 ? 0 : null)),
      bank,
    )
    expect(eighth.overall).toEqual({ correct: 1, total: 8, percent: 13 })
  })

  it('ENG-33 subjects without items are omitted', () => {
    const score = scorePercent([item('computing-0', 0)], bank)
    expect(Object.keys(score.subjects)).toEqual(['computing'])
    expect(score.subjects.portuguese).toBeUndefined()
    expect('portuguese' in score.subjects).toBe(false)
  })
})
