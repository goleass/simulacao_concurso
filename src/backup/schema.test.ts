import { describe, expect, it } from 'vitest'
import { finishedAttempt, openAttempt, validBackup } from './fixtures'
import { backupSchema } from './schema'

const accepts = (value: unknown) => backupSchema.safeParse(value).success

describe('backupSchema', () => {
  it('accepts a valid backup and returns it unchanged', () => {
    const backup = validBackup()
    const parsed = backupSchema.parse(backup)
    expect(parsed).toEqual(backup)
  })

  it('accepts empty tables', () => {
    expect(accepts({ ...validBackup(), attempts: [], stats: [], reviews: [] })).toBe(true)
  })

  it('rejects format_version 2 and a missing format_version', () => {
    expect(accepts({ ...validBackup(), format_version: 2 })).toBe(false)
    expect(accepts({ ...validBackup(), format_version: 0 })).toBe(false)
    expect(accepts({ ...validBackup(), format_version: '1' })).toBe(false)
    const withoutVersion: Record<string, unknown> = { ...validBackup() }
    delete withoutVersion.format_version
    expect(accepts(withoutVersion)).toBe(false)
  })

  it('rejects a wrong shape: missing tables, non-arrays, non-objects', () => {
    const withoutReviews: Record<string, unknown> = { ...validBackup() }
    delete withoutReviews.reviews
    expect(accepts(withoutReviews)).toBe(false)
    expect(accepts({ ...validBackup(), stats: {} })).toBe(false)
    expect(accepts({ ...validBackup(), attempts: 'x' })).toBe(false)
    expect(accepts(null)).toBe(false)
    expect(accepts([])).toBe(false)
    expect(accepts('backup')).toBe(false)
  })

  it('rejects invalid metadata: exported_at, app_version, unknown keys', () => {
    expect(accepts({ ...validBackup(), exported_at: '2026-12-10' })).toBe(false)
    expect(accepts({ ...validBackup(), exported_at: 'yesterday' })).toBe(false)
    expect(accepts({ ...validBackup(), app_version: '' })).toBe(false)
    expect(accepts({ ...validBackup(), settings: {} })).toBe(false)
  })

  it('rejects invalid attempt records', () => {
    const bad = (patch: object) => accepts({ ...validBackup(), attempts: [{ ...finishedAttempt, ...patch }] })
    expect(bad({})).toBe(true)
    expect(bad({ id: '' })).toBe(false)
    expect(bad({ mode: 'exam' })).toBe(false)
    expect(bad({ started_at: '2026-12-01' })).toBe(false)
    expect(bad({ started_at: 1.5 })).toBe(false)
    expect(bad({ finished_at: -1 })).toBe(false)
    expect(bad({ current_index: null })).toBe(false)
    expect(bad({ items: [{ question_id: 'q1', option_order: [0], response: -1, flagged: false }] })).toBe(false)
    expect(bad({ items: [{ question_id: 'q1', option_order: ['a'], response: 0, flagged: false }] })).toBe(false)
    expect(bad({ items: [{ question_id: 'q1', option_order: [0], response: 0 }] })).toBe(false)
    expect(bad({ result: { overall: { correct: 1, total: 2, percent: 50 } } })).toBe(false)
    expect(bad({ warnings: [1] })).toBe(false)
    expect(bad({ extra: true })).toBe(false)
  })

  it('rejects invalid stats and review records', () => {
    const stat = { question_id: 'q1', seen: 1, correct: 1, wrong: 0, last_seen_at: 1, correct_streak: 1, in_mistakes: false }
    const review = { question_id: 'q1', decision: 'approve', comment: '', date: '2026-12-01' }
    const withStats = (patch: object) => accepts({ ...validBackup(), stats: [{ ...stat, ...patch }] })
    const withReview = (patch: object) => accepts({ ...validBackup(), reviews: [{ ...review, ...patch }] })
    expect(withStats({})).toBe(true)
    expect(withStats({ seen: -1 })).toBe(false)
    expect(withStats({ in_mistakes: 'no' })).toBe(false)
    expect(withStats({ question_id: '' })).toBe(false)
    expect(withReview({})).toBe(true)
    expect(withReview({ decision: 'reject' })).toBe(false)
    expect(withReview({ date: '01/12/2026' })).toBe(false)
    expect(withReview({ date: '2026-02-30' })).toBe(false)
    expect(withReview({ comment: null })).toBe(false)
  })

  it('rejects duplicate keys and more than one attempt in progress', () => {
    const backup = validBackup()
    expect(accepts({ ...backup, attempts: [finishedAttempt, finishedAttempt] })).toBe(false)
    expect(accepts({ ...backup, stats: [backup.stats[0], backup.stats[0]] })).toBe(false)
    expect(accepts({ ...backup, reviews: [backup.reviews[0], backup.reviews[0]] })).toBe(false)
    expect(accepts({ ...backup, attempts: [openAttempt, { ...openAttempt, id: 'other-open' }] })).toBe(false)
  })
})
