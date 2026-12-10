import type { subjectIds } from '../schemas/question'

export type SubjectId = (typeof subjectIds)[number]

/** Random source returning a float in [0, 1). */
export type Rng = () => number

/** One question of an attempt. `response` is the original option index, or null for blank. */
export interface Item {
  question_id: string
  option_order: number[]
  response: number | null
  flagged: boolean
}

export type Outcome = 'correct' | 'wrong' | 'blank'

export interface QuestionStats {
  question_id: string
  seen: number
  correct: number
  wrong: number
  /** Epoch milliseconds. */
  last_seen_at: number
  correct_streak: number
  in_mistakes: boolean
}

export type StatsMap = Record<string, QuestionStats>

export interface EngineSettings {
  officialOnly: boolean
}

export interface Shortage {
  subject: SubjectId
  name: string
  missing: number
}

export interface AssembleResult {
  items: Item[]
  shortages: Shortage[]
}

export interface ComponentScore {
  subject: SubjectId
  name: string
  correct: number
  min_correct: number
  points: number
}

export interface FullScore {
  components: ComponentScore[]
  total: number
  status: 'approved' | 'eliminated'
  reasons: string[]
  /** Ids of items whose question is not in the bank. */
  missing: string[]
}

export interface PercentEntry {
  correct: number
  total: number
  percent: number
}

export interface PercentScore {
  subjects: Partial<Record<SubjectId, PercentEntry>>
  overall: PercentEntry
}
