import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { passageSchema } from '../../src/schemas/passage'
import { profileSchema } from '../../src/schemas/profile'
import { questionSchema, type Question } from '../../src/schemas/question'

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as unknown[]
const questions: Question[] = read('e2e/fixtures/data/questions/bank.json').map((q) =>
  questionSchema.parse(q),
)
const passages = read('e2e/fixtures/data/passages/bank.json').map((p) => passageSchema.parse(p))
const profile = profileSchema.parse(
  JSON.parse(readFileSync('data/profiles/montenegro-2026-nutritionist.json', 'utf8')),
)

const eligible = questions.filter((q) => q.status === 'official' || q.status === 'reviewed')

describe('e2e fixture', () => {
  it('has one full Montenegro exam of eligible families per component', () => {
    expect(profile.components.map((c) => c.questions)).toEqual([5, 5, 10, 5, 5, 10])
    for (const c of profile.components) {
      const families = new Set(eligible.filter((q) => q.subject === c.subject).map((q) => q.family))
      expect(families.size, c.subject).toBe(c.questions)
    }
    expect(eligible).toHaveLength(41)
    expect(questions).toHaveLength(44)
    expect(questions.every((q) => q.id.startsWith('e2e-'))).toBe(true)
  })

  it('has a passage group, a locked question and a two-member family', () => {
    expect(passages.map((p) => p.id)).toContain('e2e-passage-1')
    const group = eligible.filter((q) => q.passage_id === 'e2e-passage-1')
    expect(group).toHaveLength(2)
    expect(group.every((q) => q.subject === 'portuguese')).toBe(true)
    expect(eligible.filter((q) => q.lock_options)).toHaveLength(1)
    const sizes = new Map<string, number>()
    for (const q of eligible) sizes.set(q.family, (sizes.get(q.family) ?? 0) + 1)
    const twoMember = [...sizes].filter(([, n]) => n === 2)
    expect(twoMember).toHaveLength(1)
    expect(eligible.find((q) => q.family === twoMember[0][0] && q.source.type === 'variation')).toBeDefined()
  })

  it('has 2 drafts and 1 voided question', () => {
    expect(questions.filter((q) => q.status === 'draft')).toHaveLength(2)
    expect(questions.filter((q) => q.status === 'voided')).toHaveLength(1)
  })
})
