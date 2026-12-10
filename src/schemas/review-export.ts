import { z } from 'zod'

/** Shape of the file the draft review screen exports and `apply-reviews` reads. */
export const reviewExportSchema = z.object({
  exported_at: z.iso.datetime(),
  reviews: z.array(
    z.object({
      question_id: z.string().min(1),
      decision: z.enum(['approve', 'problem']),
      comment: z.string(),
      date: z.iso.date(),
    }),
  ),
})
