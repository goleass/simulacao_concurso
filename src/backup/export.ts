import { db } from '@/db/db'
import packageJson from '../../package.json'
import type { Backup } from './schema'

const pad = (value: number, width = 2) => String(value).padStart(width, '0')

/** `simulado-backup-YYYY-MM-DD.json` for the local calendar day of `date`. */
export const backupFileName = (date: Date): string =>
  `simulado-backup-${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`

/** Every record of `attempts`, `stats` and `reviews`, read in one consistent snapshot. */
export const exportBackup = async (now: Date = new Date()): Promise<Backup> => {
  const [attempts, stats, reviews] = await db.transaction('r', db.attempts, db.stats, db.reviews, () =>
    Promise.all([db.attempts.toArray(), db.stats.toArray(), db.reviews.toArray()]),
  )
  return {
    format_version: 1,
    exported_at: now.toISOString(),
    app_version: packageJson.version,
    attempts,
    stats,
    reviews,
  }
}
