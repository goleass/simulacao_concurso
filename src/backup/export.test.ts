import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { updateSettings } from '@/db/settings'
import packageJson from '../../package.json'
import { backupFileName, exportBackup } from './export'
import { finishedAttempt, openAttempt, sampleReviews, sampleStats } from './fixtures'
import { backupSchema } from './schema'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('exportBackup', () => {
  it('includes every record and metadata', async () => {
    await updateSettings({ theme: 'dark' })
    await db.attempts.bulkAdd([finishedAttempt, openAttempt])
    await db.stats.bulkAdd(sampleStats)
    await db.reviews.bulkAdd(sampleReviews)

    const backup = await exportBackup(new Date('2026-12-10T15:30:45.123Z'))

    expect(backup).toEqual({
      format_version: 1,
      exported_at: '2026-12-10T15:30:45.123Z',
      app_version: packageJson.version,
      attempts: [finishedAttempt, openAttempt],
      stats: sampleStats,
      reviews: sampleReviews,
    })
    // settings are device preferences, not part of the backup
    expect(Object.keys(backup).sort()).toEqual(
      ['app_version', 'attempts', 'exported_at', 'format_version', 'reviews', 'stats'],
    )
    expect(backupSchema.safeParse(backup).success).toBe(true)
  })

  it('empty tables give empty arrays', async () => {
    const backup = await exportBackup(new Date('2026-12-10T00:00:00.000Z'))

    expect(backup.format_version).toBe(1)
    expect(backup.attempts).toEqual([])
    expect(backup.stats).toEqual([])
    expect(backup.reviews).toEqual([])
    expect(backupSchema.safeParse(backup).success).toBe(true)
  })
})

describe('backupFileName', () => {
  it('formats the local date as YYYY-MM-DD with zero padding', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59))).toBe('simulado-backup-2026-01-05.json')
    expect(backupFileName(new Date(2026, 11, 31, 0, 0))).toBe('simulado-backup-2026-12-31.json')
  })
})
