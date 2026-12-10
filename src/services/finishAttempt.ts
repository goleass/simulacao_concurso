import { db, type Attempt } from '../db/db'
import { scoreFull, scorePercent } from '../engine/score'
import { profiles, questions as bankQuestions } from '../data/bank'
import { remainingSeconds } from '../lib/countdown'
import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'

interface Deps {
  profile?: Profile
  questions?: readonly Question[]
  /**
   * Runs inside the finishing transaction, after the result is set and before it commits.
   * `results` uses it to write `stats` in the same transaction (RES-30).
   */
  inTransaction?: (finished: Attempt) => Promise<void>
}

/** Idempotent: an already-finished attempt is returned unchanged. */
export const finishAttempt = (id: string, now: number, deps: Deps = {}): Promise<Attempt> =>
  db.transaction('rw', db.attempts, db.stats, async () => {
    const attempt = await db.attempts.get(id)
    if (!attempt) throw new Error(`Attempt not found: ${id}`)
    if (attempt.finished_at !== null) return attempt

    const profile = deps.profile ?? profiles.find((p) => p.id === attempt.profile_id)
    if (!profile) throw new Error(`Profile not found: ${attempt.profile_id}`)
    const questions = deps.questions ?? bankQuestions

    const finished: Attempt = {
      ...attempt,
      finished_at: now,
      remaining_s:
        attempt.mode === 'full' ? remainingSeconds(attempt.started_at, profile.duration_min, now) : 0,
      result:
        attempt.mode === 'full'
          ? scoreFull(profile, attempt.items, questions)
          : scorePercent(attempt.items, questions),
    }
    await db.attempts.put(finished)
    await deps.inTransaction?.(finished)
    return finished
  })
