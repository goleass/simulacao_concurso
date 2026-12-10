import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { profileSchema } from '../schemas/profile'

describe('montenegro profile', () => {
  it('matches the PRD table in order', () => {
    const profile = profileSchema.parse(
      JSON.parse(readFileSync('data/profiles/montenegro-2026-nutritionist.json', 'utf8')),
    )
    expect(profile.id).toBe('montenegro-2026-nutritionist')
    expect(profile.board).toBe('FUNDATEC')
    expect(profile.duration_min).toBe(210)
    expect(profile.min_total_points).toBe(40)
    expect(
      profile.components.map((c) => [c.subject, c.name, c.questions, c.points, c.min_correct]),
    ).toEqual([
      ['portuguese', 'Língua Portuguesa', 5, 1.5, 1],
      ['municipal_law_montenegro', 'Legislação Municipal', 5, 1.5, 1],
      ['specific_law', 'Legislação Específica', 10, 1.75, 1],
      ['computing', 'Informática', 5, 0.75, 1],
      ['logical_reasoning', 'Raciocínio Lógico', 5, 0.75, 1],
      ['specific_knowledge', 'Conhecimentos Específicos', 10, 4, 5],
    ])
    const max = profile.components.reduce((s, c) => s + c.questions * c.points, 0)
    expect(max).toBe(80)
  })
})
