import { describe, expect, it } from 'vitest'
import {
  formatSubjectCoverage,
  formatTopicCoverage,
  subjectCoverage,
  topicCoverage,
} from './coverage'
import { readBank } from './read-bank'

const bank = readBank('scripts/fixtures/coverage')

describe('coverage', () => {
  it('prints six subject rows with eligible, minimum and goal', () => {
    const rows = subjectCoverage(bank)
    expect(rows.map((r) => [r.subject, r.min, r.goal])).toEqual([
      ['specific_knowledge', 60, 150],
      ['specific_law', 40, 80],
      ['portuguese', 20, 40],
      ['logical_reasoning', 15, 30],
      ['computing', 15, 30],
      ['municipal_law_montenegro', 15, 30],
    ])
    const lines = formatSubjectCoverage(rows).split('\n')
    expect(lines).toHaveLength(6)
    expect(lines[2]).toBe('portuguese: 3 eligible (min 20, goal 40)')
    expect(lines[0]).toBe('specific_knowledge: 0 eligible (min 60, goal 150)')
  })

  it('counts one per question, a family is not collapsed', () => {
    // fixture: family c-reviewed has two eligible members (c-reviewed and its variation c-reviewed-v1)
    const eligibleInFamily = bank.questions.filter(
      ({ item }) => (item as { family: string }).family === 'c-reviewed',
    ).length
    expect(eligibleInFamily).toBe(2)
    const rows = Object.fromEntries(subjectCoverage(bank).map((r) => [r.subject, r.eligible]))
    // official + 2 family members = 3, not 2
    expect(rows.portuguese).toBe(3)
    expect(topicCoverage(bank).find((r) => r.topic === 'syntax')?.eligible).toBe(3)
  })

  it('counts only official and reviewed as eligible', () => {
    // fixture: portuguese has official, reviewed (with a reviewed variation), draft and voided; computing only a draft
    const rows = Object.fromEntries(subjectCoverage(bank).map((r) => [r.subject, r.eligible]))
    expect(rows.portuguese).toBe(3)
    expect(rows.computing).toBe(0)
  })

  it('lists every topic with eligible and draft counts, zeros included', () => {
    const rows = topicCoverage(bank)
    expect(rows).toEqual([
      { subject: 'portuguese', topic: 'syntax', eligible: 3, draft: 1 },
      { subject: 'portuguese', topic: 'punctuation', eligible: 0, draft: 0 },
      { subject: 'computing', topic: 'email', eligible: 0, draft: 1 },
    ])
    expect(formatTopicCoverage(rows).split('\n')).toEqual([
      'portuguese/syntax: 3 eligible, 1 draft',
      'portuguese/punctuation: 0 eligible, 0 draft',
      'computing/email: 0 eligible, 1 draft',
    ])
  })
})
