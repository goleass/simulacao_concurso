import { db } from '@/db/db'
import { backupSchema, type Backup } from './schema'

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: 'invalid' }

/** Validates everything in the file text; nothing is written. */
export const parseBackup = (text: string): ParseResult => {
  let json: unknown
  try {
    // editors and some file apps prepend a byte order mark
    json = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, error: 'invalid' }
  }
  const parsed = backupSchema.safeParse(json)
  return parsed.success ? { ok: true, backup: parsed.data as Backup } : { ok: false, error: 'invalid' }
}

/**
 * Replaces `attempts`, `stats` and `reviews` with the backup's records in one
 * transaction; any failure rolls every table back. Records for questions that
 * are not in the bank are kept as they are.
 */
export const importBackup = (backup: Backup): Promise<void> =>
  db.transaction('rw', db.attempts, db.stats, db.reviews, async () => {
    await Promise.all([db.attempts.clear(), db.stats.clear(), db.reviews.clear()])
    await db.attempts.bulkAdd(backup.attempts)
    await db.stats.bulkAdd(backup.stats)
    await db.reviews.bulkAdd(backup.reviews)
  })
