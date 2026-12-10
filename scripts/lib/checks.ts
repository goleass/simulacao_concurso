import { statSync } from 'node:fs'
import { join } from 'node:path'
import type { ZodType } from 'zod'
import { passageSchema } from '../../src/schemas/passage'
import { profileSchema } from '../../src/schemas/profile'
import { questionSchema, type Question } from '../../src/schemas/question'
import { topicSchema } from '../../src/schemas/topic'
import type { Bank } from './read-bank'

const idOf = (item: unknown, index: number) => {
  const id = (item as { id?: unknown } | null)?.id
  return typeof id === 'string' ? id : `#${index + 1}`
}

const isFile = (path: string) => {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

/** Runs every validation rule (FND-20..FND-28) and returns the messages, one per problem. */
export function checkBank(bank: Bank): { errors: string[] } {
  const errors = [...bank.errors]

  function parse<T>(
    entries: Bank['questions'],
    schema: ZodType<T>,
    label = (item: unknown, i: number) => idOf(item, i),
  ) {
    return entries.flatMap(({ file, item }, i) => {
      const r = schema.safeParse(item)
      if (r.success) return [{ file, data: r.data }]
      for (const issue of r.error.issues) {
        errors.push(`${file}: ${label(item, i)}: ${issue.path.join('.') || '(item)'}: ${issue.message}`)
      }
      return []
    })
  }

  const questions = parse<Question>(bank.questions, questionSchema)
  const passages = parse(bank.passages, passageSchema)
  const topics = parse(bank.topics, topicSchema, (item, i) => `topic ${idOf(item, i)}`)
  const profiles = parse(bank.profiles, profileSchema)

  // FND-21: duplicated ids across all files
  const firstFile = new Map<string, string>()
  const byId = new Map<string, Question>()
  for (const { file, data: q } of questions) {
    const first = firstFile.get(q.id)
    if (first) errors.push(`duplicated id "${q.id}" in ${first} and ${file}`)
    else {
      firstFile.set(q.id, file)
      byId.set(q.id, q)
    }
  }

  const pairs = new Set(topics.map(({ data: t }) => `${t.subject}/${t.topic}`))
  const passageIds = new Set(passages.map(({ data: p }) => p.id))
  const subjectsByFamily = new Map<string, Set<string>>()

  for (const { file, data: q } of questions) {
    const at = `${file}: ${q.id}`
    if (!pairs.has(`${q.subject}/${q.topic}`)) {
      errors.push(`${at}: unknown (subject, topic) pair (${q.subject}, ${q.topic})`)
    }
    if (q.passage_id !== null && !passageIds.has(q.passage_id)) {
      errors.push(`${at}: passage_id "${q.passage_id}" names no passage`)
    }
    if (q.source.type !== 'variation' && q.family !== q.id) {
      errors.push(`${at}: family "${q.family}" must equal id`)
    }
    if (q.source.type === 'variation' && q.source.of) {
      const origin = byId.get(q.source.of)
      if (!origin) errors.push(`${at}: source.of "${q.source.of}" names no existing question`)
      else if (origin.family !== q.family) {
        errors.push(`${at}: source.of "${q.source.of}" is in family "${origin.family}", not "${q.family}"`)
      }
    }
    if (q.image !== null && !isFile(join(bank.root, 'public', q.image))) {
      errors.push(`${at}: image file missing: public/${q.image}`)
    }
    const subjects = subjectsByFamily.get(q.family) ?? new Set<string>()
    subjects.add(q.subject)
    subjectsByFamily.set(q.family, subjects)
  }

  for (const [family, subjects] of subjectsByFamily) {
    if (subjects.size > 1) errors.push(`family "${family}" mixes subjects: ${[...subjects].join(', ')}`)
  }

  const topicSubjects = new Set(topics.map(({ data: t }) => t.subject))
  for (const { file, data: p } of profiles) {
    for (const c of p.components) {
      if (!topicSubjects.has(c.subject)) {
        errors.push(`${file}: profile "${p.id}" subject "${c.subject}" has no topics`)
      }
    }
  }

  return { errors }
}
