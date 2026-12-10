import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { questionSchema, subjectIds } from '../../src/schemas/question'

describe('samples', () => {
  it('six reviewed generated questions, one per profile subject', () => {
    const items = JSON.parse(readFileSync('data/questions/samples.json', 'utf8')) as unknown[]
    const questions = items.map((q) => questionSchema.parse(q))
    expect(questions).toHaveLength(6)
    expect(questions.map((q) => q.subject).sort()).toEqual(
      subjectIds.filter((id) => id !== 'general_knowledge' && id !== 'other_municipal_law').sort(),
    )
    for (const q of questions) {
      expect(q.status, q.id).toBe('reviewed')
      expect(q.source.type, q.id).toBe('generated')
      expect(q.references.length, q.id).toBeGreaterThanOrEqual(1)
    }
  })
})
