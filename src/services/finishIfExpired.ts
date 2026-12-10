import { profiles } from '../data/bank'
import type { Attempt } from '../db/db'
import { remainingSeconds } from '../lib/countdown'
import { finishAttempt } from '../db/finishAttempt'

/** True when a `full` attempt in progress has run out of time. */
export const isExpired = (attempt: Attempt, now: number): boolean => {
  if (attempt.mode !== 'full' || attempt.finished_at !== null) return false
  const profile = profiles.find((p) => p.id === attempt.profile_id)
  return profile !== undefined && remainingSeconds(attempt.started_at, profile.duration_min, now) === 0
}

/** Finishes an expired `full` attempt (idempotent) and reports whether it was expired. */
export const finishIfExpired = async (attempt: Attempt, now: number): Promise<boolean> => {
  if (!isExpired(attempt, now)) return false
  await finishAttempt(attempt.id, now)
  return true
}
