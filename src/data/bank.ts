import { z } from 'zod'
import { passageSchema } from '@/schemas/passage'
import { profileSchema } from '@/schemas/profile'
import { questionSchema } from '@/schemas/question'
import { topicListSchema } from '@/schemas/topic'

const load = <T extends z.ZodType>(schema: T, files: Record<string, unknown>) =>
  Object.values(files).flatMap((file) => z.array(schema).parse(file))

export const questions = load(
  questionSchema,
  import.meta.glob('@bank/questions/*.json', { eager: true, import: 'default' }),
)
export const passages = load(
  passageSchema,
  import.meta.glob('@bank/passages/*.json', { eager: true, import: 'default' }),
)
export const profiles = Object.values(
  import.meta.glob('/data/profiles/*.json', { eager: true, import: 'default' }),
).map((file) => profileSchema.parse(file))
export const topics = Object.values(
  import.meta.glob('/data/topics.json', { eager: true, import: 'default' }),
).flatMap((file) => topicListSchema.parse(file))
