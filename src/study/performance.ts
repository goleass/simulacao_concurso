import type { Attempt } from '../db/db'
import type { QuestionStats } from '../engine/types'
import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import type { Topic } from '../schemas/topic'

export interface Rate {
  answers: number
  /** Whole percent correct; `null` ("sem dados") when there are no answers. */
  percent: number | null
}

export interface SubjectRow extends Rate {
  subject: Question['subject']
  name: string
}

export interface TopicRow extends Rate {
  subject: Question['subject']
  topic: string
  name: string
}

export interface GradePoint {
  attempt_id: string
  finished_at: number
  total: number
}

const MIN_WEAK_ANSWERS = 3
const WEAKEST_COUNT = 5

/** `round(100 × correct / answers)` in integers, halves up. */
const rate = (correct: number, answers: number): Rate => ({
  answers,
  percent: answers === 0 ? null : Math.floor((200 * correct + answers) / (2 * answers)),
})

/** Sums `correct` and `wrong` of the stats whose question is in the bank, by `key(question)`. */
const tally = (
  questions: readonly Question[],
  stats: readonly QuestionStats[],
  key: (q: Question) => string,
): Map<string, { correct: number; answers: number }> => {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const totals = new Map<string, { correct: number; answers: number }>()
  for (const s of stats) {
    const question = byId.get(s.question_id)
    if (!question) continue
    const t = totals.get(key(question)) ?? { correct: 0, answers: 0 }
    t.correct += s.correct
    t.answers += s.correct + s.wrong
    totals.set(key(question), t)
  }
  return totals
}

export const subjectPerformance = (
  profile: Pick<Profile, 'components'>,
  questions: readonly Question[],
  stats: readonly QuestionStats[],
): SubjectRow[] => {
  const totals = tally(questions, stats, (q) => q.subject)
  return profile.components.map(({ subject, name }) => {
    const t = totals.get(subject) ?? { correct: 0, answers: 0 }
    return { subject, name, ...rate(t.correct, t.answers) }
  })
}

/** One row per topic of the profile's subjects, in `topics` order. */
export const topicPerformance = (
  profile: Pick<Profile, 'components'>,
  topics: readonly Topic[],
  questions: readonly Question[],
  stats: readonly QuestionStats[],
): TopicRow[] => {
  const totals = tally(questions, stats, (q) => `${q.subject}/${q.topic}`)
  const subjects = new Set(profile.components.map((c) => c.subject))
  return topics
    .filter((t) => subjects.has(t.subject))
    .map(({ subject, topic, name }) => {
      const t = totals.get(`${subject}/${topic}`) ?? { correct: 0, answers: 0 }
      return { subject, topic, name, ...rate(t.correct, t.answers) }
    })
}

/** Lowest percent first; ties: more answers, then name. Only topics with at least 3 answers. */
export const weakestTopics = (rows: readonly TopicRow[]): TopicRow[] =>
  rows
    .filter((r) => r.percent !== null && r.answers >= MIN_WEAK_ANSWERS)
    .sort(
      (a, b) =>
        (a.percent as number) - (b.percent as number) ||
        b.answers - a.answers ||
        a.name.localeCompare(b.name, 'pt-BR'),
    )
    .slice(0, WEAKEST_COUNT)

/** Total points of the finished full exams of a profile, oldest first. */
export const gradeSeries = (attempts: readonly Attempt[], profileId: string): GradePoint[] =>
  attempts
    .flatMap((a) =>
      a.mode === 'full' &&
      a.profile_id === profileId &&
      a.finished_at !== null &&
      a.result &&
      'total' in a.result
        ? [{ attempt_id: a.id, finished_at: a.finished_at, total: a.result.total }]
        : [],
    )
    .sort((a, b) => a.finished_at - b.finished_at)
