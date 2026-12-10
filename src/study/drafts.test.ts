import { describe, expect, it } from 'vitest'
import type { Review } from '../db/db'
import { makeQuestion } from '../engine/fixtures'
import { pendingDrafts, reviewCounts } from './drafts'

const draft = (id: string, updated_at: string) => makeQuestion({ id, status: 'draft', updated_at })
const review = (question_id: string, date: string, decision: Review['decision'] = 'approve'): Review => ({
  question_id,
  decision,
  comment: '',
  date,
})
const ids = (questions: { id: string }[]) => questions.map((q) => q.id)

describe('pendingDrafts', () => {
  it('STD-14 pending when unreviewed or updated after review', () => {
    const bank = [
      draft('none', '2026-12-01'),
      draft('older', '2026-12-05'),
      draft('same', '2026-12-05'),
      draft('newer', '2026-12-05'),
    ]
    const reviews = [
      review('older', '2026-12-04'),
      review('same', '2026-12-05'),
      review('newer', '2026-12-06'),
    ]

    expect(ids(pendingDrafts(bank, reviews))).toEqual(['none', 'older'])
  })

  it('STD-39 a problem review returns the draft on the same day, an approve does not', () => {
    const bank = [
      draft('flagged-same', '2026-12-10'),
      draft('flagged-before', '2026-12-09'),
      draft('flagged-after', '2026-12-11'),
      draft('approved-same', '2026-12-10'),
      draft('approved-after', '2026-12-11'),
    ]
    const reviews = [
      review('flagged-same', '2026-12-10', 'problem'),
      review('flagged-before', '2026-12-10', 'problem'),
      review('flagged-after', '2026-12-10', 'problem'),
      review('approved-same', '2026-12-10', 'approve'),
      review('approved-after', '2026-12-10', 'approve'),
    ]
    expect(ids(pendingDrafts(bank, reviews))).toEqual(['flagged-same', 'flagged-after', 'approved-after'])
  })

  it('STD-39 a time-stamped problem review also returns the draft on its day', () => {
    const reviews = [review('a', '2026-12-10T18:30:00.000Z', 'problem')]
    expect(ids(pendingDrafts([draft('a', '2026-12-10')], reviews))).toEqual(['a'])
  })

  it('STD-14 a draft with a review dated after its update is not pending', () => {
    expect(pendingDrafts([draft('a', '2026-12-01')], [review('a', '2026-12-02', 'problem')])).toEqual([])
  })

  it('STD-14 a review stamped with a time still compares by its day', () => {
    const reviews = [review('a', '2026-12-05T18:30:00.000Z')]
    expect(pendingDrafts([draft('a', '2026-12-05')], reviews)).toEqual([])
    expect(ids(pendingDrafts([draft('a', '2026-12-06')], reviews))).toEqual(['a'])
  })

  it('STD-14 questions that are not drafts are excluded', () => {
    const bank = [
      draft('d', '2026-12-01'),
      makeQuestion({ id: 'r', status: 'reviewed' }),
      makeQuestion({ id: 'o', status: 'official' }),
      makeQuestion({ id: 'v', status: 'voided' }),
    ]
    expect(ids(pendingDrafts(bank, []))).toEqual(['d'])
  })

  it('STD-14 keeps bank order', () => {
    const bank = [draft('c', '2026-12-01'), draft('a', '2026-12-01'), draft('b', '2026-12-01')]
    expect(ids(pendingDrafts(bank, [review('a', '2026-12-09')]))).toEqual(['c', 'b'])
  })

  it('STD-14 a review of a question outside the bank changes nothing', () => {
    expect(ids(pendingDrafts([draft('a', '2026-12-01')], [review('gone', '2026-12-09')]))).toEqual(['a'])
  })
})

describe('reviewCounts', () => {
  it('STD-19 counts pending drafts and saved decisions', () => {
    const bank = [draft('a', '2026-12-01'), draft('b', '2026-12-01'), draft('c', '2026-12-01')]
    const reviews = [review('a', '2026-12-02'), review('b', '2026-12-02', 'problem')]

    expect(reviewCounts(bank, reviews)).toEqual({ pending: 1, decided: 2 })
  })

  it('STD-19 empty inputs give zero and zero', () => {
    expect(reviewCounts([], [])).toEqual({ pending: 0, decided: 0 })
  })
})
