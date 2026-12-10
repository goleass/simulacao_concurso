import type { Attempt } from '../db/db'
import { formatPoints } from '../engine/score'
import type { Profile } from '../schemas/profile'

/** e.g. "52,50 de 80,00". */
export const formatGrade = (points: number, max: number): string =>
  `${formatPoints(points, 2)} de ${formatPoints(max, 2)}`

/** `Xh YYmin` or `YYmin`; a full attempt that ran out of time shows the profile duration. */
export const formatTimeSpent = (attempt: Attempt, profile: Profile): string => {
  const elapsed = Math.floor(((attempt.finished_at ?? attempt.started_at) - attempt.started_at) / 60_000)
  const minutes = attempt.mode === 'full' ? Math.min(elapsed, profile.duration_min) : elapsed
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h === 0 ? `${m}min` : `${h}h ${String(m).padStart(2, '0')}min`
}
