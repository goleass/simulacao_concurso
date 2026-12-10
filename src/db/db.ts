import Dexie, { type EntityTable } from 'dexie'
import type { FullScore, Item, PercentScore, QuestionStats } from '../engine/types'

export type AttemptMode = 'full' | 'mini' | 'practice' | 'mistakes'

export interface Attempt {
  id: string
  profile_id: string
  mode: AttemptMode
  /** Epoch milliseconds. */
  started_at: number
  /** Epoch milliseconds; null while in progress. */
  finished_at: number | null
  remaining_s: number
  items: Item[]
  current_index: number
  warnings: string[]
  /** `FullScore` for a full exam, `PercentScore` otherwise; null while in progress. */
  result: FullScore | PercentScore | null
}

export interface Review {
  question_id: string
  decision: 'approve' | 'problem'
  comment: string
  date: string
}

export interface Settings {
  key: 'app'
  active_profile_id: string
  theme: 'system' | 'light' | 'dark'
  font_size: number
  official_only: boolean
}

export const defaultSettings: Settings = {
  key: 'app',
  active_profile_id: 'montenegro-2026-nutritionist',
  theme: 'system',
  font_size: 16,
  official_only: false,
}

class SimuladoDb extends Dexie {
  attempts!: EntityTable<Attempt, 'id'>
  stats!: EntityTable<QuestionStats, 'question_id'>
  reviews!: EntityTable<Review, 'question_id'>
  settings!: EntityTable<Settings, 'key'>

  constructor() {
    super('simulado')
    this.version(1).stores({
      attempts: 'id',
      stats: 'question_id',
      reviews: 'question_id',
      settings: 'key',
    })
    this.on('populate', (tx) => {
      tx.table('settings').add(defaultSettings)
    })
  }
}

export const db = new SimuladoDb()
