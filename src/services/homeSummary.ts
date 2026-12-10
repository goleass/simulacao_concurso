import { countedItems } from '../db/applyAttemptStats'
import type { Attempt } from '../db/db'
import { formatPoints, scorePercent } from '../engine/score'
import type { FullScore } from '../engine/types'
import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'

export interface LastGrade {
  text: string
  status: 'Aprovada' | 'Eliminada'
}

/** Latest finished full attempt as "52,25 de 80", or null. */
export const lastGrade = (attempts: readonly Attempt[], profile: Profile): LastGrade | null => {
  const latest = attempts
    .filter((a) => a.mode === 'full' && a.finished_at !== null && a.result !== null)
    .sort((a, b) => b.finished_at! - a.finished_at!)[0]
  if (!latest) return null
  const result = latest.result as FullScore
  const maxCents = profile.components.reduce(
    (sum, c) => sum + c.questions * Math.round(c.points * 100),
    0,
  )
  return {
    text: `${formatPoints(result.total, 2)} de ${formatPoints(maxCents / 100)}`,
    status: result.status === 'approved' ? 'Aprovada' : 'Eliminada',
  }
}

/** Name of the subject with the lowest hit rate over finished attempts; ties by profile order. */
export const weakestSubject = (
  attempts: readonly Attempt[],
  profile: Profile,
  bank: readonly Question[],
): string | null => {
  const items = attempts.filter((a) => a.finished_at !== null).flatMap(countedItems)
  const { subjects } = scorePercent(items, bank)
  let weakest: { name: string; correct: number; total: number } | null = null
  for (const component of profile.components) {
    const entry = subjects[component.subject]
    if (!entry) continue
    // correct/total < best.correct/best.total, cross-multiplied to stay exact
    if (!weakest || entry.correct * weakest.total < weakest.correct * entry.total) {
      weakest = { name: component.name, correct: entry.correct, total: entry.total }
    }
  }
  return weakest?.name ?? null
}
