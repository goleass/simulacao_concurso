import { describe, expect, it } from 'vitest'
import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import { makeQuestion, montenegro } from './fixtures'
import { formatPoints, scoreFull } from './score'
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
