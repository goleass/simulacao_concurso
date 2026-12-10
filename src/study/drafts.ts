import type { Review } from '../db/db'
import type { Question } from '../schemas/question'

/**
 * Drafts still to review, in bank order: no review yet, or `updated_at` later than the date of the
 * question's review (a flagged draft returns once it is corrected). Both are `YYYY-MM-DD` strings.
 */
export const pendingDrafts = (
  questions: readonly Question[],
  reviews: readonly Review[],
): Question[] => {
  const reviewDate = new Map(reviews.map((r) => [r.question_id, r.date.slice(0, 10)]))
  return questions.filter((q) => {
    if (q.status !== 'draft') return false
    const date = reviewDate.get(q.id)
    return date === undefined || q.updated_at > date
  })
}

export const reviewCounts = (
  questions: readonly Question[],
  reviews: readonly Review[],
): { pending: number; decided: number } => ({
  pending: pendingDrafts(questions, reviews).length,
  decided: reviews.length,
})
