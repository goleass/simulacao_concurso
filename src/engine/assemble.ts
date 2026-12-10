import type { Profile } from '../schemas/profile'
import type { Question } from '../schemas/question'
import { eligibleQuestions } from './eligibility'
import { pickFamilies } from './families'
import { orderAndBuildItems } from './order'
import type { AssembleResult, EngineSettings, Rng, Shortage, StatsMap } from './types'

export const assembleFull = (
  profile: Profile,
  questions: readonly Question[],
  stats: StatsMap,
  settings: EngineSettings,
  rng: Rng,
): AssembleResult => {
  const picked: Question[] = []
  const shortages: Shortage[] = []
  for (const component of profile.components) {
    const eligible = eligibleQuestions(questions, component.subject, settings)
    const chosen = pickFamilies(eligible, stats, component.questions, rng)
    picked.push(...chosen)
    if (chosen.length < component.questions) {
      shortages.push({
        subject: component.subject,
        name: component.name,
        missing: component.questions - chosen.length,
      })
    }
  }
  return { items: orderAndBuildItems(profile, picked, rng), shortages }
}

export const formatShortage = ({ name, missing }: Shortage): string =>
  missing === 1 ? `falta 1 questão de ${name}` : `faltam ${missing} questões de ${name}`
