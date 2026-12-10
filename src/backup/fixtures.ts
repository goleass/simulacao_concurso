import type { Attempt, Review } from '@/db/db'
import { makeStats } from '@/engine/fixtures'
import type { QuestionStats } from '@/engine/types'
import type { Backup } from './schema'

export const finishedAttempt: Attempt = {
  id: 'attempt-finished',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: 1_700_000_000_000,
  finished_at: 1_700_000_600_000,
  remaining_s: 0,
  items: [
    { question_id: 'q1', option_order: [2, 0, 1, 3], response: 0, flagged: true },
    { question_id: 'q2', option_order: [0, 1, 2, 3], response: null, flagged: false },
  ],
  current_index: 1,
  warnings: ['Faltam questões em Informática'],
  result: {
    subjects: { computing: { correct: 1, total: 2, percent: 50 } },
    overall: { correct: 1, total: 2, percent: 50 },
  },
}

export const openAttempt: Attempt = {
  id: 'attempt-open',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'full',
  started_at: 1_700_001_000_000,
  finished_at: null,
  remaining_s: 3600,
  items: [{ question_id: 'q1', option_order: [0, 1, 2, 3], response: 2, flagged: false }],
  current_index: 0,
  warnings: [],
  result: null,
}

export const sampleStats: QuestionStats[] = [
  makeStats('q1', { seen: 3, correct: 2, wrong: 1, last_seen_at: 1_700_000_600_000, in_mistakes: true }),
  makeStats('q2'),
]

export const sampleReviews: Review[] = [
  { question_id: 'q1', decision: 'approve', comment: '', date: '2026-12-01' },
  { question_id: 'q2', decision: 'problem', comment: 'Gabarito errado', date: '2026-12-02' },
]

export const validBackup = (): Backup => ({
  format_version: 1,
  exported_at: '2026-12-10T12:00:00.000Z',
  app_version: '0.0.0',
  attempts: [finishedAttempt, openAttempt],
  stats: sampleStats,
  reviews: sampleReviews,
})
