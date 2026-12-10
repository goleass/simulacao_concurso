import { describe, expect, it } from 'vitest'
import { profileSchema } from './profile'

const component = {
  subject: 'portuguese',
  name: 'Língua Portuguesa',
  questions: 5,
  points: 1.5,
  min_correct: 1,
}
const valid = {
  id: 'montenegro-2026-nutritionist',
  name: 'Montenegro/RS 2026 — Nutricionista',
  board: 'FUNDATEC',
  duration_min: 210,
  min_total_points: 40,
  components: [component],
}

describe('profile schema', () => {
  it('accepts a valid profile', () => {
    expect(profileSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects an empty components list', () => {
    expect(profileSchema.safeParse({ ...valid, components: [] }).success).toBe(false)
  })

  it('rejects min_correct above questions', () => {
    const bad = { ...valid, components: [{ ...component, min_correct: 6 }] }
    expect(profileSchema.safeParse(bad).success).toBe(false)
    const equal = { ...valid, components: [{ ...component, min_correct: 5 }] }
    expect(profileSchema.safeParse(equal).success).toBe(true)
  })
})
