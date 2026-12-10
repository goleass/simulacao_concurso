import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { topicListSchema } from './topic'

const approved: Record<string, string[]> = {
  specific_knowledge: ['pnae', 'food_guides', 'pnan_plansan_sisvan', 'health_programs', 'nutrients_dris', 'life_cycles', 'nutritional_assessment', 'diet_therapy', 'food_safety_regulation', 'microbiology_foodborne_disease', 'purchasing_storage', 'food_composition_technique', 'cfn_ethics', 'sustainability'],
  specific_law: ['federal_constitution', 'rs_constitution', 'eca', 'elderly_statute', 'disability_statute', 'racial_equality_statutes', 'maria_da_penha', 'decree_rs_48598', 'crimes_against_administration', 'administrative_improbity', 'lai', 'law_13460', 'lgpd', 'ombudsman', 'public_ethics_service'],
  municipal_law_montenegro: ['organic_law', 'lc_2635_1990', 'lc_6228_2015', 'lc_7533_2026'],
  portuguese: ['reading_comprehension', 'text_genres', 'cohesion_coherence', 'semantics', 'spelling_accentuation', 'morphology', 'syntax', 'regency_crase', 'agreement', 'pronoun_placement', 'punctuation'],
  computing: ['windows', 'word_processor', 'spreadsheet', 'presentation', 'email', 'browsers', 'digital_security', 'artificial_intelligence'],
  general_knowledge: ['local_history_geography', 'current_affairs', 'general_other'],
  other_municipal_law: ['organic_law_other', 'civil_servants_statute_other', 'codes_other', 'municipal_law_other'],
  logical_reasoning: ['propositions_connectives', 'truth_tables', 'equivalences_de_morgan', 'quantifiers', 'arguments', 'sequences', 'logic_diagrams'],
}

const topics = topicListSchema.parse(JSON.parse(readFileSync('data/topics.json', 'utf8')))

describe('topics', () => {
  it('lists exactly the approved slugs per subject', () => {
    const bySubject: Record<string, string[]> = {}
    for (const t of topics) (bySubject[t.subject] ??= []).push(t.topic)
    expect(Object.keys(bySubject).sort()).toEqual(Object.keys(approved).sort())
    for (const [subject, slugs] of Object.entries(approved)) {
      expect(bySubject[subject].slice().sort(), subject).toEqual(slugs.slice().sort())
    }
    expect(topics).toHaveLength(66)
  })

  it('every name is non-empty', () => {
    for (const t of topics) expect(t.name.trim().length, t.topic).toBeGreaterThan(0)
    expect(topicListSchema.safeParse([{ subject: 'portuguese', topic: 'syntax', name: '' }]).success).toBe(false)
  })
})
