import type { SubjectId } from '@/engine/types'

/** pt-BR names of the subjects that belong to no profile component (AD-006). */
export const extraSubjectNames: Partial<Record<SubjectId, string>> = {
  general_knowledge: 'Conhecimentos Gerais',
  other_municipal_law: 'Legislação de Outros Municípios',
}
