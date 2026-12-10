import { getAssemblyOptions } from '../db/assemblyOptions'
import { createAttempt, discardInProgress } from '../db/attempts'
import { db, type Attempt } from '../db/db'
import { assembleFull, assembleMini, assembleMistakes, formatShortage } from '../engine/assemble'
import { defaultRng } from '../engine/shuffle'
import type { Rng, StatsMap } from '../engine/types'
import { profiles, questions as bankQuestions } from '../data/bank'
import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'

export const NO_QUESTIONS_ERROR = 'Não há questões disponíveis para este perfil.'

interface Deps {
  profile?: Profile
  questions?: readonly Question[]
  now?: number
  rng?: Rng
  /** Deletes the in-progress attempt together with creating the new one, only once assemble succeeded. */
  replaceInProgress?: boolean
}

export type StartResult = { id: string; warnings: string[] } | { error: string }

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const startAttempt = async (
  mode: 'full' | 'mini' | 'mistakes',
  size?: 10 | 20,
  deps: Deps = {},
): Promise<StartResult> => {
  const settings = await db.settings.get('app')
  const profile =
    deps.profile ?? profiles.find((p) => p.id === settings?.active_profile_id) ?? profiles[0]
  const questions = deps.questions ?? bankQuestions
  const rng = deps.rng ?? defaultRng()
  const stats: StatsMap = Object.fromEntries((await db.stats.toArray()).map((s) => [s.question_id, s]))
  const engineSettings = await getAssemblyOptions()

  const { items, shortages } =
    mode === 'full'
      ? assembleFull(profile, questions, stats, engineSettings, rng)
      : mode === 'mini'
        ? assembleMini(profile, size ?? 10, questions, stats, engineSettings, rng)
        : { items: assembleMistakes(questions, stats, engineSettings, rng), shortages: [] }
  if (items.length === 0) return { error: NO_QUESTIONS_ERROR }

  const warnings = shortages.map((s) => capitalize(formatShortage(s)))
  const startedAt = deps.now ?? Date.now()
  const attempt: Attempt = {
    id: crypto.randomUUID(),
    profile_id: profile.id,
    mode,
    started_at: startedAt,
    finished_at: null,
    remaining_s: mode === 'full' ? profile.duration_min * 60 : 0,
    items,
    current_index: 0,
    warnings,
    result: null,
  }
  await db.transaction('rw', db.attempts, async () => {
    if (deps.replaceInProgress) await discardInProgress()
    await createAttempt(attempt)
  })
  return { id: attempt.id, warnings }
}
