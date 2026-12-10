import { describe, expect, it } from 'vitest'
import { subjectIds } from '@/schemas/question'
import { extraSubjectNames } from './subjectNames'
import { montenegro } from '@/engine/fixtures'

describe('extraSubjectNames', () => {
  it('AD-006 names the two subjects outside the profile in pt-BR', () => {
    expect(extraSubjectNames.general_knowledge).toBe('Conhecimentos Gerais')
    expect(extraSubjectNames.other_municipal_law).toBe('Legislação de Outros Municípios')
  })

  it('AD-006 every subject id is named by the Montenegro profile or by the extra names', () => {
    const profileSubjects = new Set(montenegro.components.map((c) => c.subject))
    for (const id of subjectIds) {
      expect(profileSubjects.has(id) || id in extraSubjectNames, id).toBe(true)
    }
  })
})
