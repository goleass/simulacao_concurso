import { describe, expect, it } from 'vitest'
import { passageSchema } from './passage'

const valid = {
  id: 'p1',
  title: 'Texto I',
  content: 'Era uma vez **um texto** de apoio.',
  source: 'FUNDATEC 2026',
}

describe('passage schema', () => {
  it('accepts a valid passage', () => {
    expect(passageSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects empty content and missing fields', () => {
    expect(passageSchema.safeParse({ ...valid, content: '' }).success).toBe(false)
    for (const field of Object.keys(valid)) {
      const copy: Record<string, unknown> = { ...valid }
      delete copy[field]
      expect(passageSchema.safeParse(copy).success, field).toBe(false)
    }
  })
})
