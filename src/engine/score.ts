import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import type {
  ComponentScore,
  FullScore,
  Item,
  PercentEntry,
  PercentScore,
  SubjectId,
} from './types'

/** pt-BR number: comma decimal, at most two decimals, at least `minDecimals`. */
export const formatPoints = (value: number, minDecimals = 0): string => {
  let text = value.toFixed(2)
  for (let decimals = 2; decimals > minDecimals && text.endsWith('0'); decimals--) {
    text = text.slice(0, -1)
  }
  return text.replace(/\.$/, '').replace('.', ',')
}

/** A voided question counts as correct; a blank or missing question counts as wrong. */
const isCorrect = (item: Item, question: Question): boolean =>
  question.status === 'voided' || item.response === question.answer

export const scoreFull = (
  profile: Profile,
  items: readonly Item[],
  questions: readonly Question[],
): FullScore => {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const correctBySubject = new Map<string, number>()
  const missing: string[] = []
  for (const item of items) {
    const question = byId.get(item.question_id)
    if (!question) {
      missing.push(item.question_id)
    } else if (isCorrect(item, question)) {
      correctBySubject.set(question.subject, (correctBySubject.get(question.subject) ?? 0) + 1)
    }
  }

  const components: ComponentScore[] = profile.components.map((c) => {
    const correct = correctBySubject.get(c.subject) ?? 0
    return {
      subject: c.subject,
      name: c.name,
      correct,
      min_correct: c.min_correct,
      points: correct * c.points,
    }
  })
  // Rounded to cents so float sums of non-dyadic points (0.3 + 0.6) compare exactly.
  const total = Math.round(components.reduce((sum, c) => sum + c.points, 0) * 100) / 100

  const reasons = components
    .filter((c) => c.correct < c.min_correct)
    .map(
      (c) =>
        `${c.name}: ${c.correct} ${c.correct === 1 ? 'acerto' : 'acertos'}, mínimo ${c.min_correct}`,
    )
  if (total < profile.min_total_points) {
    reasons.push(
      `Total ${formatPoints(total, 2)}, mínimo ${formatPoints(profile.min_total_points)}`,
    )
  }

  return {
    components,
    total,
    status: reasons.length === 0 ? 'approved' : 'eliminated',
    reasons,
    missing,
  }
}

const toEntry = (correct: number, total: number): PercentEntry => ({
  correct,
  total,
  percent: total === 0 ? 0 : Math.round((correct / total) * 100),
})

/** Hit rate per subject and overall; subjects without items are omitted. */
export const scorePercent = (
  items: readonly Item[],
  questions: readonly Question[],
): PercentScore => {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const tally = new Map<SubjectId, { correct: number; total: number }>()
  let correct = 0
  for (const item of items) {
    const question = byId.get(item.question_id)
    const hit = question !== undefined && isCorrect(item, question)
    if (hit) correct += 1
    if (question) {
      const entry = tally.get(question.subject) ?? { correct: 0, total: 0 }
      entry.total += 1
      if (hit) entry.correct += 1
      tally.set(question.subject, entry)
    }
  }
  return {
    subjects: Object.fromEntries(
      [...tally].map(([subject, t]) => [subject, toEntry(t.correct, t.total)]),
    ),
    overall: toEntry(correct, items.length),
  }
}
