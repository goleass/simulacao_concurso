import { z } from 'zod'
import { subjectIds } from './question'

const componentSchema = z
  .object({
    subject: z.enum(subjectIds),
    name: z.string().min(1),
    questions: z.number().int().positive(),
    points: z.number(),
    min_correct: z.number().int().min(0),
  })
  .refine((c) => c.min_correct <= c.questions, {
    path: ['min_correct'],
    message: 'min_correct must not exceed questions',
  })

export const profileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  board: z.string().min(1),
  duration_min: z.number().int().positive(),
  min_total_points: z.number(),
  components: z.array(componentSchema).min(1),
})

export type Profile = z.infer<typeof profileSchema>
