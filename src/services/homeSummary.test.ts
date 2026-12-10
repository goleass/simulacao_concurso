import { describe, expect, it } from 'vitest'
import type { Attempt } from '../db/db'
import { makeQuestion, montenegro } from '../engine/fixtures'
import type { FullScore, Item } from '../engine/types'
import type { Question } from '../schemas/question'
import { lastGrade, weakestSubject } from './homeSummary'

const score = (total: number, status: FullScore['status']): FullScore => ({
  components: [],
  total,
  status,
  reasons: [],
  missing: [],
})

const attempt = (id: string, overrides: Partial<Attempt> = {}): Attempt => ({
  id,
  profile_id: montenegro.id,
  mode: 'full',
  started_at: 1000,
  finished_at: null,
  remaining_s: 0,
  items: [],
  current_index: 0,
  warnings: [],
  result: null,
  ...overrides,
})

describe('homeSummary', () => {
  it('no finished full attempt gives empty last grade', () => {
    expect(lastGrade([], montenegro)).toBeNull()
    expect(
      lastGrade(
        [
          attempt('open'),
          attempt('mini', { mode: 'mini', finished_at: 5000, result: { subjects: {}, overall: { correct: 0, total: 0, percent: 0 } } }),
        ],
        montenegro,
      ),
    ).toBeNull()
  })

  it('last grade formats 52.25 as 52,25 de 80 with status', () => {
    const attempts = [
      attempt('old', { finished_at: 2000, result: score(30, 'eliminated') }),
      attempt('new', { finished_at: 9000, result: score(52.25, 'approved') }),
      attempt('mid', { finished_at: 5000, result: score(10, 'eliminated') }),
      attempt('open'),
    ]

    expect(lastGrade(attempts, montenegro)).toEqual({ text: '52,25 de 80', status: 'Aprovada' })
    expect(lastGrade([attempts[0]], montenegro)).toEqual({ text: '30,00 de 80', status: 'Eliminada' })
  })

  it('no finished attempt gives no weakest subject', () => {
    expect(weakestSubject([], montenegro, [])).toBeNull()
    const bank = [makeQuestion({ id: 'p0', subject: 'portuguese' })]
    const open = attempt('open', {
      items: [{ question_id: 'p0', option_order: [0, 1, 2, 3], response: 3, flagged: false }],
    })
    expect(weakestSubject([open], montenegro, bank)).toBeNull()
  })

  it('weakest subject is lowest percentage with ties by profile order', () => {
    const bank: Question[] = []
    const items = (subject: Question['subject'], hits: number, total: number): Item[] =>
      Array.from({ length: total }, (_, i) => {
        const id = `${subject}-${bank.length}`
        bank.push(makeQuestion({ id, subject, answer: 0 }))
        return {
          question_id: id,
          option_order: [0, 1, 2, 3],
          response: i < hits ? 0 : null,
          flagged: false,
        }
      })
    // portuguese 1/2 = 50%; specific_law 1/3 and computing 2/6 are both 33.3%; logical 3/4 = 75%
    const a1 = attempt('a1', {
      finished_at: 2000,
      items: [...items('portuguese', 1, 2), ...items('specific_law', 1, 3), ...items('logical_reasoning', 3, 4)],
    })
    const a2 = attempt('a2', { mode: 'mini', finished_at: 3000, items: items('computing', 2, 6) })
    // unfinished attempt must not count: it would make portuguese 0%
    const open = attempt('open', { items: items('portuguese', 0, 10) })

    expect(weakestSubject([a1, a2, open], montenegro, bank)).toBe('Legislação Específica')
    // computing (33%) alone against portuguese (50%): computing is the weakest
    const a3 = attempt('a3', { finished_at: 4000, items: items('portuguese', 1, 2) })
    expect(weakestSubject([a2, a3], montenegro, bank)).toBe('Informática')
  })

  it('weakest subject ignores the items skipped in an ended mistakes attempt', () => {
    const bank = [
      makeQuestion({ id: 'pt', subject: 'portuguese', answer: 0 }),
      makeQuestion({ id: 'pt-skip1', subject: 'portuguese', answer: 0 }),
      makeQuestion({ id: 'pt-skip2', subject: 'portuguese', answer: 0 }),
      makeQuestion({ id: 'co', subject: 'computing', answer: 0 }),
      makeQuestion({ id: 'co2', subject: 'computing', answer: 0 }),
    ]
    const item = (question_id: string, response: number | null): Item => ({
      question_id,
      option_order: [0, 1, 2, 3],
      response,
      flagged: false,
    })
    // portuguese: 1 right of 1 answered (100%), 2 skipped; computing: 1 of 2 (50%)
    const ended = attempt('x', {
      mode: 'mistakes',
      finished_at: 2000,
      items: [item('pt', 0), item('pt-skip1', null), item('pt-skip2', null), item('co', 0), item('co2', 1)],
    })

    expect(weakestSubject([ended], montenegro, bank)).toBe('Informática')
  })
})
