import type { Question } from '../schemas/question'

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
