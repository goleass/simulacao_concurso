import type { Outcome, QuestionStats } from './types'

export type StatsCounters = Omit<QuestionStats, 'question_id'>

/** Next stats for a question after one answer; the caller adds `question_id`. */
export const nextStats = (
  prev: QuestionStats | undefined,
  outcome: Outcome,
  now: number,
): StatsCounters => {
  const seen = (prev?.seen ?? 0) + 1
  const correct = prev?.correct ?? 0
  const wrong = prev?.wrong ?? 0
  const streak = prev?.correct_streak ?? 0
  const inMistakes = prev?.in_mistakes ?? false

  if (outcome === 'correct') {
    const correct_streak = streak + 1
    return {
      seen,
      correct: correct + 1,
      wrong,
      last_seen_at: now,
      correct_streak,
      in_mistakes: inMistakes && correct_streak < 2,
    }
  }
  return { seen, correct, wrong: wrong + 1, last_seen_at: now, correct_streak: 0, in_mistakes: true }
}
