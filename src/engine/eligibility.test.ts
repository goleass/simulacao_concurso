import { describe, expect, it } from 'vitest'
import { eligibleQuestions, isEligible } from './eligibility'
import { makeQuestion } from './fixtures'

const bank = [
  makeQuestion({ id: 'p-official', subject: 'portuguese', status: 'official' }),
  makeQuestion({ id: 'p-reviewed', subject: 'portuguese', status: 'reviewed' }),
  makeQuestion({ id: 'p-draft', subject: 'portuguese', status: 'draft' }),
  makeQuestion({ id: 'p-voided', subject: 'portuguese', status: 'voided' }),
  makeQuestion({ id: 'c-official', subject: 'computing', status: 'official' }),
  makeQuestion({ id: 'c-reviewed', subject: 'computing', status: 'reviewed' }),
]

const ids = (qs: { id: string }[]) => qs.map((q) => q.id)

describe('eligibility', () => {
  it('ENG-01 only official or reviewed questions of the subject are eligible', () => {
    const settings = { officialOnly: false }
    expect(ids(eligibleQuestions(bank, 'portuguese', settings))).toEqual(['p-official', 'p-reviewed'])
    expect(ids(eligibleQuestions(bank, 'computing', settings))).toEqual(['c-official', 'c-reviewed'])
    expect(ids(eligibleQuestions(bank, 'logical_reasoning', settings))).toEqual([])
    expect(isEligible(bank[2], 'portuguese', settings)).toBe(false)
    expect(isEligible(bank[3], 'portuguese', settings)).toBe(false)
    expect(isEligible(bank[0], 'computing', settings)).toBe(false)
  })

  it('ENG-03 officialOnly keeps only official questions', () => {
    const settings = { officialOnly: true }
    expect(ids(eligibleQuestions(bank, 'portuguese', settings))).toEqual(['p-official'])
    expect(ids(eligibleQuestions(bank, 'computing', settings))).toEqual(['c-official'])
    expect(isEligible(bank[1], 'portuguese', settings)).toBe(false)
  })
})
