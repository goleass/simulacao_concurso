import type { Question } from '../schemas/question'
import type { EngineSettings, SubjectId } from './types'

export const isEligible = (
  question: Question,
  subject: SubjectId,
  settings: EngineSettings,
): boolean =>
  question.subject === subject &&
  (question.status === 'official' || (!settings.officialOnly && question.status === 'reviewed'))

export const eligibleQuestions = (
  questions: readonly Question[],
  subject: SubjectId,
  settings: EngineSettings,
): Question[] => questions.filter((q) => isEligible(q, subject, settings))
