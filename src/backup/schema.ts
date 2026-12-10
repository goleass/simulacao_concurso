import type { Attempt, Review } from '@/db/db'
import type { QuestionStats } from '@/engine/types'

// The Zod definition lives under src/schemas (single source of schemas).
export { backupSchema } from '@/schemas/backup'

/** The backup file, typed with the Dexie record types the schema validates. */
export interface Backup {
  format_version: 1
  exported_at: string
  app_version: string
  attempts: Attempt[]
  stats: QuestionStats[]
  reviews: Review[]
}
