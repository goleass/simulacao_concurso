import { describe, expect, it, vi } from 'vitest'
import { makeQuestion } from './fixtures'
import { correctLetter, materialize } from './materialize'
import type { Item } from './types'

const item = (question_id: string, option_order: number[]): Item => ({
  question_id,
  option_order,
  response: null,
  flagged: false,
})

const four = makeQuestion({ id: 'four', options: ['o0', 'o1', 'o2', 'o3'], answer: 1 })
const five = makeQuestion({ id: 'five', options: ['o0', 'o1', 'o2', 'o3', 'o4'], answer: 4 })

describe('materialize', () => {
  it('ENG-15 options are relettered by stored position', () => {
    // answer 1 sits at position 3 of [2,0,3,1] -> D
    expect(correctLetter(item('four', [2, 0, 3, 1]), four)).toBe('D')
    expect(correctLetter(item('four', [0, 1, 2, 3]), four)).toBe('B')
    // answer 4 sits at position 0 of [4,2,0,1,3] -> A; at position 4 of identity -> E
    expect(correctLetter(item('five', [4, 2, 0, 1, 3]), five)).toBe('A')
    expect(correctLetter(item('five', [0, 1, 2, 3, 4]), five)).toBe('E')

    const [shown] = materialize([item('four', [2, 0, 3, 1])], [four])
    expect(shown.options).toEqual([
      { letter: 'A', text: 'o2', index: 2 },
      { letter: 'B', text: 'o0', index: 0 },
      { letter: 'C', text: 'o3', index: 3 },
      { letter: 'D', text: 'o1', index: 1 },
    ])
    expect(shown.options.find((o) => o.index === four.answer)!.letter).toBe('D')
    const [shownFive] = materialize([item('five', [4, 2, 0, 1, 3])], [five])
    expect(shownFive.options.map((o) => o.letter)).toEqual(['A', 'B', 'C', 'D', 'E'])
  })

  it('ENG-17 materialize replays the stored order', () => {
    const items = [item('five', [3, 1, 4, 0, 2]), item('four', [1, 3, 0, 2])]
    const bank = [four, five]
    const first = materialize(items, bank)
    expect(first.map((d) => d.question.id)).toEqual(['five', 'four'])
    expect(first[0].options.map((o) => o.text)).toEqual(['o3', 'o1', 'o4', 'o0', 'o2'])
    expect(first[1].options.map((o) => o.text)).toEqual(['o1', 'o3', 'o0', 'o2'])
    // takes only (items, questions) and consumes no randomness at all
    expect(materialize.length).toBe(2)
    const random = vi.spyOn(Math, 'random')
    const crypto = vi.spyOn(globalThis.crypto, 'getRandomValues')
    try {
      expect(materialize(items, bank)).toEqual(first)
      expect(random).not.toHaveBeenCalled()
      expect(crypto).not.toHaveBeenCalled()
    } finally {
      random.mockRestore()
      crypto.mockRestore()
    }
  })
})
