import { isEligible } from '../engine/eligibility'
import type { EngineSettings, SubjectId } from '../engine/types'
import type { Question } from '../schemas/question'
import { db } from './db'

export interface Notebook {
  /** Eligible questions whose stats say `in_mistakes`. */
  questions: Question[]
  count: number
  bySubject: Partial<Record<SubjectId, number>>
}

/** Notebook entries missing from the bank or not eligible are left out. */
export const getNotebook = async (
  questions: readonly Question[],
  settings: EngineSettings,
): Promise<Notebook> => {
  const inNotebook = new Set(
    (await db.stats.filter((row) => row.in_mistakes).toArray()).map((row) => row.question_id),
  )
  const eligible = questions.filter(
    (q) => inNotebook.has(q.id) && isEligible(q, q.subject, settings),
  )
  const bySubject: Notebook['bySubject'] = {}
  for (const q of eligible) bySubject[q.subject] = (bySubject[q.subject] ?? 0) + 1
  return { questions: eligible, count: eligible.length, bySubject }
}
