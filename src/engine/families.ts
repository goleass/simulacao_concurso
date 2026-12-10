import type { Question } from '../schemas/question'
import { randomInt, shuffle } from './shuffle'
import type { Rng, StatsMap } from './types'

interface Candidate {
  question: Question
  band: 0 | 1 | 2
  latestSeen: number
}

/**
 * Picks at most one question per family from already-eligible questions.
 * Families are ranked never-seen, then in-mistakes, then oldest `last_seen_at`;
 * order is random within a band. Result is in rank order.
 */
export const pickFamilies = (
  questions: readonly Question[],
  stats: StatsMap,
  count: number,
  rng: Rng,
): Question[] => {
  const families = new Map<string, Question[]>()
  for (const q of questions) {
    families.set(q.family, [...(families.get(q.family) ?? []), q])
  }

  const candidates: Candidate[] = [...families.values()].map((members) => {
    const seenMembers = members.filter((m) => (stats[m.id]?.seen ?? 0) > 0)
    const latestSeen = Math.max(-Infinity, ...seenMembers.map((m) => stats[m.id].last_seen_at))
    let pool = members
    if (members.length >= 2 && seenMembers.length > 0) {
      const last = seenMembers.find((m) => stats[m.id].last_seen_at === latestSeen)!
      pool = members.filter((m) => m !== last)
    }
    const band =
      seenMembers.length === 0 ? 0 : members.some((m) => stats[m.id]?.in_mistakes) ? 1 : 2
    return { question: pool[randomInt(rng, pool.length)], band, latestSeen }
  })

  return shuffle(candidates, rng)
    .sort((a, b) => a.band - b.band || (a.band === 2 ? a.latestSeen - b.latestSeen : 0))
    .slice(0, count)
    .map((c) => c.question)
}
