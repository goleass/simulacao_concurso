import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import { shuffle } from './shuffle'
import type { Item, Rng } from './types'

const toItem = (q: Question, rng: Rng): Item => {
  const identity = q.options.map((_, i) => i)
  return {
    question_id: q.id,
    option_order: q.lock_options ? identity : shuffle(identity, rng),
    response: null,
    flagged: false,
  }
}

/**
 * Shuffles questions, keeps same-passage questions together and builds the attempt items.
 */
export const orderGroup = (picked: readonly Question[], rng: Rng): Item[] => {
  const shuffled = shuffle(picked, rng)
  const ordered: Question[] = []
  for (const q of shuffled) {
    if (ordered.includes(q)) continue
    ordered.push(q)
    if (q.passage_id !== null) {
      ordered.push(...shuffled.filter((o) => o !== q && o.passage_id === q.passage_id))
    }
  }
  return ordered.map((q) => toItem(q, rng))
}

/**
 * Orders picked questions by profile component, random within a subject with
 * same-passage questions kept together, and builds the attempt items.
 */
export const orderAndBuildItems = (
  profile: Profile,
  picked: readonly Question[],
  rng: Rng,
): Item[] =>
  profile.components.flatMap((component) =>
    orderGroup(
      picked.filter((q) => q.subject === component.subject),
      rng,
    ),
  )
