import { nextStats } from '../engine/stats'
import type { Outcome, QuestionStats, StatsMap } from '../engine/types'
import type { Question } from '../schemas/question'
import type { Attempt } from './db'

/**
 * The items that count for score and stats: a `mistakes` or `practice` attempt counts only answered
 * items (she skipped the rest by ending early); every other mode counts all of them.
 */
export const countedItems = (attempt: Attempt) =>
  attempt.mode === 'mistakes' || attempt.mode === 'practice'
    ? attempt.items.filter((i) => i.response !== null)
    : attempt.items

/**
 * New `stats` rows for the counted items of a finished attempt. A `mistakes` attempt counts only
 * answered items; `full` and `mini` count a blank as wrong. A `practice` attempt counts nothing.
 */
export const computeAttemptStats = (
  attempt: Attempt,
  prev: StatsMap,
  finishedAt: number,
  questions: readonly Question[],
): QuestionStats[] => {
  if (attempt.mode === 'practice') return []
  const byId = new Map(questions.map((q) => [q.id, q]))
  const rows: QuestionStats[] = []
  for (const item of countedItems(attempt)) {
    const question = byId.get(item.question_id)
    if (!question) continue
    // same rule as the score: a voided question counts as correct
    const outcome: Outcome =
      question.status === 'voided' || item.response === question.answer ? 'correct' : 'wrong'
    rows.push({
      question_id: item.question_id,
      ...nextStats(prev[item.question_id], outcome, finishedAt),
    })
  }
  return rows
}
