import { db, type Review } from './db'

/** Local calendar day as `YYYY-MM-DD`. */
const dayOf = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, i) => String(part).padStart(i === 0 ? 4 : 2, '0'))
    .join('-')

/** Keeps only the latest decision per question; a `problem` needs a non-blank comment. */
export const saveReview = async (
  question_id: string,
  decision: Review['decision'],
  comment: string,
  now: Date = new Date(),
): Promise<void> => {
  if (decision === 'problem' && comment.trim() === '') {
    throw new Error('A problem decision needs a comment')
  }
  await db.reviews.put({
    question_id,
    decision,
    comment: decision === 'approve' ? '' : comment,
    date: dayOf(now),
  })
}

export const listReviews = (): Promise<Review[]> => db.reviews.toArray()

export interface ReviewExport {
  filename: string
  body: { exported_at: string; reviews: Review[] }
}

/** Every row of `reviews`, ready to download. */
export const buildExport = async (now: Date = new Date()): Promise<ReviewExport> => ({
  filename: `reviews-${dayOf(now)}.json`,
  body: { exported_at: now.toISOString(), reviews: await listReviews() },
})
