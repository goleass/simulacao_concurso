import { z } from 'zod'
import { subjectIds } from './question'

export const topicSchema = z.object({
  subject: z.enum(subjectIds),
  topic: z.string().min(1),
  name: z.string().min(1),
})

export const topicListSchema = z.array(topicSchema)

export type Topic = z.infer<typeof topicSchema>
