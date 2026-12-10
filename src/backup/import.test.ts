import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearHistory } from '@/db/clearHistory'
import { db } from '@/db/db'
import { getSettings, updateSettings } from '@/db/settings'
import { makeStats } from '@/engine/fixtures'
import { exportBackup } from './export'
import { finishedAttempt, openAttempt, sampleReviews, sampleStats, validBackup } from './fixtures'
import { importBackup, parseBackup } from './import'

const snapshot = async () => ({
  attempts: await db.attempts.toArray(),
  stats: await db.stats.toArray(),
  reviews: await db.reviews.toArray(),
  settings: await db.settings.toArray(),
})

const seedLocal = async () => {
  await updateSettings({ theme: 'dark', font_size: 20 })
  await db.attempts.bulkAdd([
    { ...finishedAttempt, id: 'local-finished' },
    { ...openAttempt, id: 'local-open' },
  ])
  await db.stats.bulkAdd([makeStats('local-q', { seen: 9 })])
  await db.reviews.bulkAdd([{ question_id: 'local-q', decision: 'problem', comment: 'x', date: '2026-11-30' }])
}

beforeEach(async () => {
  vi.restoreAllMocks()
  await db.delete()
  await db.open()
})

describe('parseBackup', () => {
  it('rejects invalid files without touching tables', async () => {
    await seedLocal()
    const before = await snapshot()
    const valid = validBackup()
    const invalidFiles = [
      '',
      'not json at all',
      '{"format_version": 1',
      'null',
      '[]',
      JSON.stringify({ ...valid, format_version: 2 }),
      JSON.stringify({ ...valid, format_version: 0 }),
      JSON.stringify({ ...valid, attempts: 'x' }),
      JSON.stringify({ ...valid, stats: [{ question_id: 'q1' }] }),
      JSON.stringify({ ...valid, reviews: [{ ...sampleReviews[0], date: '2026-13-01' }] }),
      JSON.stringify({ ...valid, attempts: [finishedAttempt, finishedAttempt] }),
    ]

    for (const text of invalidFiles) {
      expect(parseBackup(text), text).toEqual({ ok: false, error: 'invalid' })
    }
    expect(await snapshot()).toEqual(before)
  })

  it('accepts a file with a byte order mark and a UTC offset in exported_at', () => {
    const backup = { ...validBackup(), exported_at: '2026-12-10T09:30:00-03:00' }
    expect(parseBackup('\uFEFF' + JSON.stringify(backup))).toEqual({ ok: true, backup })
  })

  it('returns the validated backup for a valid file', () => {
    const backup = validBackup()
    expect(parseBackup(JSON.stringify(backup))).toEqual({ ok: true, backup })
  })
})

describe('importBackup', () => {
  it('replaces history tables', async () => {
    await seedLocal()
    const backup = validBackup()

    await importBackup(backup)

    expect(await db.attempts.toArray()).toEqual([finishedAttempt, openAttempt])
    expect(await db.stats.toArray()).toEqual(sampleStats)
    expect(await db.reviews.toArray()).toEqual(sampleReviews)
    // local-only records are gone, including the local in-progress attempt
    expect(await db.attempts.get('local-open')).toBeUndefined()
    // settings are kept
    const settings = await getSettings()
    expect(settings.theme).toBe('dark')
    expect(settings.font_size).toBe(20)
  })

  it('imports the same file twice with the same result', async () => {
    const backup = validBackup()
    await importBackup(backup)
    const first = await snapshot()
    await importBackup(backup)
    expect(await snapshot()).toEqual(first)
  })

  it('round trip restores deep-equal records', async () => {
    await db.attempts.bulkAdd([finishedAttempt, openAttempt])
    await db.stats.bulkAdd(sampleStats)
    await db.reviews.bulkAdd(sampleReviews)
    const before = await snapshot()

    const text = JSON.stringify(await exportBackup())
    await clearHistory()
    expect(await db.attempts.count()).toBe(0)
    const parsed = parseBackup(text)
    if (!parsed.ok) throw new Error('exported backup must parse')
    await importBackup(parsed.backup)

    expect(await snapshot()).toEqual(before)
  })

  it('rolls back on transaction failure', async () => {
    await seedLocal()
    const before = await snapshot()
    vi.spyOn(db.reviews, 'bulkAdd').mockRejectedValue(new Error('disk full'))

    await expect(importBackup(validBackup())).rejects.toThrow('disk full')

    // attempts and stats were already replaced inside the transaction: all must be restored
    expect(await snapshot()).toEqual(before)
  })

  it('keeps records for unknown questions', async () => {
    const backup = validBackup()
    backup.attempts = [
      {
        ...finishedAttempt,
        items: [{ question_id: 'not-in-the-bank', option_order: [0, 1, 2, 3], response: 1, flagged: false }],
      },
    ]
    backup.stats = [makeStats('not-in-the-bank', { in_mistakes: true })]
    backup.reviews = [{ question_id: 'not-in-the-bank', decision: 'approve', comment: '', date: '2026-12-01' }]

    await importBackup(backup)

    expect(await db.attempts.toArray()).toEqual(backup.attempts)
    expect(await db.stats.toArray()).toEqual(backup.stats)
    expect(await db.reviews.toArray()).toEqual(backup.reviews)
  })
})
