import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import { eligibleQuestions, isEligible } from './eligibility'
import { pickFamilies } from './families'
import { orderAndBuildItems, orderGroup } from './order'
import type {
  AssembleResult,
  EngineSettings,
  Item,
  Rng,
  Shortage,
  StatsMap,
  SubjectId,
} from './types'

const assembleCounts = (
  profile: Profile,
  counts: readonly number[],
  questions: readonly Question[],
  stats: StatsMap,
  settings: EngineSettings,
  rng: Rng,
): AssembleResult => {
  const picked: Question[] = []
  const shortages: Shortage[] = []
  profile.components.forEach((component, k) => {
    const eligible = eligibleQuestions(questions, component.subject, settings)
    const chosen = pickFamilies(eligible, stats, counts[k], rng)
    picked.push(...chosen)
    if (chosen.length < counts[k]) {
      shortages.push({
        subject: component.subject,
        name: component.name,
        missing: counts[k] - chosen.length,
      })
    }
  })
  return { items: orderAndBuildItems(profile, picked, rng), shortages }
}

export const assembleFull = (
  profile: Profile,
  questions: readonly Question[],
  stats: StatsMap,
  settings: EngineSettings,
  rng: Rng,
): AssembleResult =>
  assembleCounts(
    profile,
    profile.components.map((c) => c.questions),
    questions,
    stats,
    settings,
    rng,
  )

/**
 * Questions per component for a mini exam: proportional to `questions x points`,
 * largest remainder first, remainder ties broken by profile order. Aligned with `profile.components`.
 */
export const allotMini = (profile: Profile, size: number): number[] => {
  if (size !== 10 && size !== 20) throw new Error(`Invalid mini exam size: ${size}`)
  // Integer arithmetic (points in cents) so remainder ties are exact, never float noise.
  const weights = profile.components.map((c) => c.questions * Math.round(c.points * 100))
  const totalWeight = weights.reduce((a, b) => a + b, 0)
  const counts = weights.map((w) => Math.floor((w * size) / totalWeight))
  let left = size - counts.reduce((a, b) => a + b, 0)
  const byRemainder = weights
    .map((w, k) => ({ k, remainder: (w * size) % totalWeight }))
    .sort((a, b) => b.remainder - a.remainder || a.k - b.k)
  for (const { k } of byRemainder) {
    if (left === 0) break
    counts[k] += 1
    left -= 1
  }
  return counts
}

export const assembleMini = (
  profile: Profile,
  size: number,
  questions: readonly Question[],
  stats: StatsMap,
  settings: EngineSettings,
  rng: Rng,
): AssembleResult =>
  assembleCounts(profile, allotMini(profile, size), questions, stats, settings, rng)

const SESSION_SIZE = 10

export const assemblePractice = (
  subject: SubjectId,
  topic: string | null,
  questions: readonly Question[],
  stats: StatsMap,
  settings: EngineSettings,
  rng: Rng,
): Item[] => {
  const eligible = eligibleQuestions(questions, subject, settings).filter(
    (q) => topic === null || q.topic === topic,
  )
  return orderGroup(pickFamilies(eligible, stats, SESSION_SIZE, rng), rng)
}

export const assembleMistakes = (
  questions: readonly Question[],
  stats: StatsMap,
  settings: EngineSettings,
  rng: Rng,
): Item[] => {
  const mistaken = questions.filter(
    (q) => isEligible(q, q.subject, settings) && stats[q.id]?.in_mistakes === true,
  )
  return orderGroup(pickFamilies(mistaken, stats, SESSION_SIZE, rng), rng)
}

export const formatShortage = ({ name, missing }: Shortage): string =>
  missing === 1 ? `falta 1 questão de ${name}` : `faltam ${missing} questões de ${name}`
