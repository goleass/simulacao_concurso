import type { Review } from '../db/db'
import type { Question } from '../schemas/question'

/**
 * Drafts still to review, in bank order: no review yet, or `updated_at` later than the date of the
 * question's review (a flagged draft returns once it is corrected). A flagged (`problem`) draft
 * returns on the review's own day too, since the correction usually lands that day; an `approve`
 * keeps the strict "later than" rule. Both dates are `YYYY-MM-DD` strings.
 */
export const pendingDrafts = (
  questions: readonly Question[],
  reviews: readonly Review[],
): Question[] => {
  const latest = new Map(reviews.map((r) => [r.question_id, r]))
  return questions.filter((q) => {
    if (q.status !== 'draft') return false
    const review = latest.get(q.id)
    if (review === undefined) return true
    const date = review.date.slice(0, 10)
    return review.decision === 'problem' ? q.updated_at >= date : q.updated_at > date
  })
}

export const reviewCounts = (
  questions: readonly Question[],
  reviews: readonly Review[],
): { pending: number; decided: number } => ({
  pending: pendingDrafts(questions, reviews).length,
  decided: reviews.length,
})
