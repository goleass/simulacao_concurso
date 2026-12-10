import { topicSchema } from '../../src/schemas/topic'
import { subjectIds } from '../../src/schemas/question'
import { validQuestions, type Bank } from './read-bank'

type Subject = (typeof subjectIds)[number]

/** FND-29 table: minimum and goal of eligible questions per subject. */
/** Only the six profile subjects have targets; `general_knowledge` and `other_municipal_law` (AD-006) have none. */
const targets: Partial<Record<Subject, { min: number; goal: number }>> = {
  specific_knowledge: { min: 60, goal: 150 },
  specific_law: { min: 40, goal: 80 },
  portuguese: { min: 20, goal: 40 },
  logical_reasoning: { min: 15, goal: 30 },
  computing: { min: 15, goal: 30 },
  municipal_law_montenegro: { min: 15, goal: 30 },
}

const isEligible = (status: string) => status === 'official' || status === 'reviewed'

export function subjectCoverage(bank: Bank) {
  const questions = validQuestions(bank)
  return (Object.keys(targets) as Subject[]).map((subject) => ({
    subject,
    eligible: questions.filter((q) => q.subject === subject && isEligible(q.status)).length,
    ...targets[subject]!,
  }))
}

export function topicCoverage(bank: Bank) {
  const questions = validQuestions(bank)
  return bank.topics.flatMap(({ item }) => {
    const t = topicSchema.safeParse(item)
    if (!t.success) return []
    const { subject, topic } = t.data
    const own = questions.filter((q) => q.subject === subject && q.topic === topic)
    return [
      {
        subject,
        topic,
        eligible: own.filter((q) => isEligible(q.status)).length,
        draft: own.filter((q) => q.status === 'draft').length,
      },
    ]
  })
}

export const formatSubjectCoverage = (rows: ReturnType<typeof subjectCoverage>) =>
  rows.map((r) => `${r.subject}: ${r.eligible} eligible (min ${r.min}, goal ${r.goal})`).join('\n')

export const formatTopicCoverage = (rows: ReturnType<typeof topicCoverage>) =>
  rows.map((r) => `${r.subject}/${r.topic}: ${r.eligible} eligible, ${r.draft} draft`).join('\n')
