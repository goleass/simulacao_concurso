import { getAssemblyOptions } from '../db/assemblyOptions'
import { createAttempt, getAttempt } from '../db/attempts'
import { db, type Attempt } from '../db/db'
import { finishAttempt } from '../db/finishAttempt'
import { assemblePractice } from '../engine/assemble'
import { defaultRng } from '../engine/shuffle'
import { nextStats } from '../engine/stats'
import type { PercentScore, Rng, StatsMap, SubjectId } from '../engine/types'
import { profiles, questions as bankQuestions } from '../data/bank'
import type { Question } from '../schemas/question'

interface Deps {
  questions?: readonly Question[]
  now?: number
  rng?: Rng
  /** Deletes the in-progress attempt together with creating the new one, only once questions exist. */
  replaceInProgress?: boolean
}

export type StartPracticeResult = { id: string } | { empty: true }

export interface PracticeSummary {
  answered: number
  correct: number
}

/** Builds and saves a `practice` attempt, or returns `{ empty: true }` without writing anything. */
export const startPractice = async (
  subject: SubjectId,
  topic: string | null,
  deps: Deps = {},
): Promise<StartPracticeResult> => {
  const settings = await db.settings.get('app')
  const profile = profiles.find((p) => p.id === settings?.active_profile_id) ?? profiles[0]
  const stats: StatsMap = Object.fromEntries((await db.stats.toArray()).map((s) => [s.question_id, s]))
  const items = assemblePractice(
    subject,
    topic,
    deps.questions ?? bankQuestions,
    stats,
    await getAssemblyOptions(),
    deps.rng ?? defaultRng(),
  )
  if (items.length === 0) return { empty: true }

  const attempt: Attempt = {
    id: crypto.randomUUID(),
    profile_id: profile.id,
    mode: 'practice',
    started_at: deps.now ?? Date.now(),
    finished_at: null,
    remaining_s: 0,
    items,
    current_index: 0,
    warnings: [],
    result: null,
  }
  await db.transaction('rw', db.attempts, async () => {
    if (deps.replaceInProgress) {
      await db.attempts.filter((a) => a.finished_at === null).delete()
    }
    await createAttempt(attempt)
  })
  return { id: attempt.id }
}

/**
 * Saves `response` (the original option index) for the item and writes its `stats` row in the same
 * transaction. An item already answered, or an attempt already finished, is left untouched.
 */
export const answerPractice = (
  id: string,
  index: number,
  response: number,
  deps: Pick<Deps, 'questions' | 'now'> = {},
): Promise<void> =>
  db.transaction('rw', db.attempts, db.stats, async () => {
    const attempt = await db.attempts.get(id)
    if (!attempt) throw new Error(`Attempt not found: ${id}`)
    const item = attempt.items[index]
    if (!item) throw new Error(`Item not found: ${index}`)
    if (attempt.finished_at !== null || item.response !== null) return

    const question = (deps.questions ?? bankQuestions).find((q) => q.id === item.question_id)
    if (!question) throw new Error(`Question not found: ${item.question_id}`)
    item.response = response
    await db.attempts.put(attempt)
    // same rule as the score: a voided question counts as correct
    const outcome = question.status === 'voided' || response === question.answer ? 'correct' : 'wrong'
    const prev = await db.stats.get(item.question_id)
    await db.stats.put({
      question_id: item.question_id,
      ...nextStats(prev, outcome, deps.now ?? Date.now()),
    })
  })

/** Finishes the session (idempotent). Unanswered items count nowhere: no stats, not in the result. */
export const endPractice = async (
  id: string,
  deps: Pick<Deps, 'questions' | 'now'> = {},
): Promise<PracticeSummary> => {
  await finishAttempt(id, deps.now ?? Date.now(), { questions: deps.questions })
  const { overall } = (await getAttempt(id))!.result as PercentScore
  return { answered: overall.total, correct: overall.correct }
}
