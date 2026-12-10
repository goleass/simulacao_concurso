import { z } from 'zod'

export const subjectIds = [
  'portuguese',
  'municipal_law_montenegro',
  'specific_law',
  'computing',
  'logical_reasoning',
  'specific_knowledge',
] as const
export const formats = ['multiple_choice', 'true_false', 'statements', 'matching'] as const
export const statuses = ['official', 'reviewed', 'draft', 'voided'] as const
export const sourceTypes = ['official', 'variation', 'generated'] as const
export const answerKeys = ['final', 'preliminary', 'inferred'] as const

const sourceSchema = z.object({
  type: z.enum(sourceTypes),
  board: z.string().optional(),
  agency: z.string().optional(),
  year: z.number().int().optional(),
  role: z.string().optional(),
  number: z.number().int().optional(),
  of: z.string().min(1).optional(),
  answer_key: z.enum(answerKeys).optional(),
})

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), 'not a real calendar date')

export const questionSchema = z
  .object({
    id: z.string().min(1),
    family: z.string().min(1),
    subject: z.enum(subjectIds),
    topic: z.string().min(1),
    format: z.enum(formats),
    passage_id: z.string().nullable(),
    stem: z.string().min(1),
    image: z.string().min(1).nullable(),
    options: z.array(z.string().min(1)).min(4).max(5),
    answer: z.number().int().min(0),
    lock_options: z.boolean(),
    explanation: z.string().min(1),
    references: z.array(z.string()),
    source: sourceSchema,
    status: z.enum(statuses),
    updated_at: isoDate,
  })
  .superRefine((q, ctx) => {
    if (q.answer >= q.options.length) {
      ctx.addIssue({ code: 'custom', path: ['answer'], message: 'answer is outside the options' })
    }
    if (q.source.type === 'variation' && !q.source.of) {
      ctx.addIssue({ code: 'custom', path: ['source', 'of'], message: 'variation requires source.of' })
    }
    if (q.source.answer_key && q.source.type !== 'official') {
      ctx.addIssue({
        code: 'custom',
        path: ['source', 'answer_key'],
        message: 'answer_key is only allowed on an official source',
      })
    }
    if (
      q.status === 'official' &&
      (q.source.type !== 'official' ||
        (q.source.answer_key !== 'final' && q.source.answer_key !== 'preliminary'))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'official status requires an official source with a final or preliminary answer_key',
      })
    }
  })

export type Question = z.infer<typeof questionSchema>
