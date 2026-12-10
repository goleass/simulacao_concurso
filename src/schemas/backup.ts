import { z } from 'zod'
import { subjectIds } from './question'

const count = z.number().int().nonnegative()
const questionId = z.string().min(1)

const percentEntry = z.strictObject({
  correct: count,
  total: count,
  percent: z.number().min(0).max(100),
})

const fullScore = z.strictObject({
  components: z.array(
    z.strictObject({
      subject: z.enum(subjectIds),
      name: z.string(),
      correct: count,
      min_correct: count,
      points: z.number().nonnegative(),
    }),
  ),
  total: z.number().nonnegative(),
  status: z.enum(['approved', 'eliminated']),
  reasons: z.array(z.string()),
  missing: z.array(z.string()),
})

const percentScore = z.strictObject({
  subjects: z.partialRecord(z.enum(subjectIds), percentEntry),
  overall: percentEntry,
})

const attemptItem = z.strictObject({
  question_id: questionId,
  option_order: z.array(count),
  response: count.nullable(),
  flagged: z.boolean(),
})

const attempt = z.strictObject({
  id: z.string().min(1),
  profile_id: z.string().min(1),
  mode: z.enum(['full', 'mini', 'practice', 'mistakes']),
  started_at: count,
  finished_at: count.nullable(),
  remaining_s: z.number().nonnegative(),
  items: z.array(attemptItem),
  current_index: count,
  warnings: z.array(z.string()),
  result: z.union([fullScore, percentScore]).nullable(),
})

const stats = z.strictObject({
  question_id: questionId,
  seen: count,
  correct: count,
  wrong: count,
  last_seen_at: count,
  correct_streak: count,
  in_mistakes: z.boolean(),
})

const review = z.strictObject({
  question_id: questionId,
  decision: z.enum(['approve', 'problem']),
  comment: z.string(),
  date: z.iso.date(),
})

const hasUnique = (keys: string[]) => new Set(keys).size === keys.length

/** The backup file: every record of `attempts`, `stats` and `reviews`. */
export const backupSchema = z
  .strictObject({
    format_version: z.literal(1),
    exported_at: z.iso.datetime(),
    app_version: z.string().min(1),
    attempts: z.array(attempt),
    stats: z.array(stats),
    reviews: z.array(review),
  })
  .superRefine((backup, ctx) => {
    const unique = (table: 'attempts' | 'stats' | 'reviews', keys: string[], message: string) => {
      if (!hasUnique(keys)) ctx.addIssue({ code: 'custom', path: [table], message })
    }
    unique('attempts', backup.attempts.map((a) => a.id), 'Duplicate attempt id')
    unique('stats', backup.stats.map((s) => s.question_id), 'Duplicate stats question_id')
    unique('reviews', backup.reviews.map((r) => r.question_id), 'Duplicate review question_id')
    // single in-progress rule: the app never holds two open attempts
    if (backup.attempts.filter((a) => a.finished_at === null).length > 1) {
      ctx.addIssue({ code: 'custom', path: ['attempts'], message: 'More than one attempt in progress' })
    }
  })

export type Backup = z.infer<typeof backupSchema>
