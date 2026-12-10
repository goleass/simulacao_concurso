import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import type { ComponentScore, FullScore, Item } from './types'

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
  const total = components.reduce((sum, c) => sum + c.points, 0)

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
