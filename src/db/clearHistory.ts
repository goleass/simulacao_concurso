import { db } from './db'

/** Deletes every attempt, stat and review in one transaction; settings stay. */
export const clearHistory = (): Promise<void> =>
  db.transaction('rw', db.attempts, db.stats, db.reviews, async () => {
    await Promise.all([db.attempts.clear(), db.stats.clear(), db.reviews.clear()])
  })
