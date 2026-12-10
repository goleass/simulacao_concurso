import { z } from 'zod'

export const passageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
  source: z.string().min(1),
})

export type Passage = z.infer<typeof passageSchema>
