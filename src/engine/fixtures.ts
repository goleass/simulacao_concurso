import { readFileSync } from 'node:fs'
import { profileSchema } from '../schemas/profile'
import type { Question } from '../schemas/question'

/** The real Montenegro profile, read from `data/profiles`. */
export const montenegro = profileSchema.parse(
  JSON.parse(readFileSync('data/profiles/montenegro-2026-nutritionist.json', 'utf8')),
)

/** Builds a valid question for tests; override any field. */
export const makeQuestion = (overrides: Partial<Question> & { id: string }): Question => ({
  family: overrides.id,
  subject: 'portuguese',
  topic: 'topic_a',
  format: 'multiple_choice',
  passage_id: null,
  stem: 'Stem',
  image: null,
  options: ['A', 'B', 'C', 'D'],
  answer: 0,
  lock_options: false,
  explanation: 'Explanation',
  references: [],
  source: { type: 'generated' },
  status: 'reviewed',
  updated_at: '2026-01-01',
  ...overrides,
})

/** Deterministic rng (mulberry32) for tests. */
export const seededRng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Stats for a question that was seen; override any field. */
export const makeStats = (
  question_id: string,
  overrides: Partial<import('./types').QuestionStats> = {},
): import('./types').QuestionStats => ({
  question_id,
  seen: 1,
  correct: 1,
  wrong: 0,
  last_seen_at: 1,
  correct_streak: 1,
  in_mistakes: false,
  ...overrides,
})
