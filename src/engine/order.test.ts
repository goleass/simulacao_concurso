import { describe, expect, it } from 'vitest'
import { makeQuestion, montenegro, seededRng } from './fixtures'
import { orderAndBuildItems } from './order'

const subjectOf = (bank: ReturnType<typeof makeQuestion>[], id: string) =>
  bank.find((q) => q.id === id)!.subject

const manyOf = (subject: ReturnType<typeof makeQuestion>['subject'], n: number) =>
  Array.from({ length: n }, (_, i) => makeQuestion({ id: `${subject}-${i}`, subject }))

describe('order', () => {
  it('ENG-10 subjects follow profile order', () => {
    // bank deliberately listed in reverse of the profile order
    const bank = [
      ...manyOf('specific_knowledge', 3),
      ...manyOf('logical_reasoning', 2),
      ...manyOf('computing', 2),
      ...manyOf('specific_law', 3),
      ...manyOf('municipal_law_montenegro', 2),
      ...manyOf('portuguese', 2),
    ]
    const items = orderAndBuildItems(montenegro, bank, seededRng(7))
    expect(items).toHaveLength(14)
    const subjects = items.map((it) => subjectOf(bank, it.question_id))
    expect(subjects).toEqual([
      'portuguese',
      'portuguese',
      'municipal_law_montenegro',
      'municipal_law_montenegro',
      'specific_law',
      'specific_law',
      'specific_law',
      'computing',
      'computing',
      'logical_reasoning',
      'logical_reasoning',
      'specific_knowledge',
      'specific_knowledge',
      'specific_knowledge',
    ])
  })

  it('ENG-11 question order is random within a subject', () => {
    const bank = manyOf('portuguese', 8)
    const a = orderAndBuildItems(montenegro, bank, seededRng(1)).map((i) => i.question_id)
    const b = orderAndBuildItems(montenegro, bank, seededRng(2)).map((i) => i.question_id)
    expect(a).not.toEqual(b)
    const all = bank.map((q) => q.id).sort()
    expect([...a].sort()).toEqual(all)
    expect([...b].sort()).toEqual(all)
  })

  it('ENG-12 questions sharing a passage stay together', () => {
    const shared = ['s1', 's2', 's3'].map((id) => makeQuestion({ id, passage_id: 'text-1' }))
    const other = ['o1', 'o2'].map((id) => makeQuestion({ id, passage_id: 'text-2' }))
    const loose = ['l1', 'l2', 'l3', 'l4', 'l5'].map((id) => makeQuestion({ id }))
    const bank = [shared[0], loose[0], other[0], loose[1], shared[1], loose[2], other[1], loose[3], shared[2], loose[4]]
    for (let seed = 1; seed <= 25; seed++) {
      const order = orderAndBuildItems(montenegro, bank, seededRng(seed)).map((i) => i.question_id)
      expect(order).toHaveLength(10)
      for (const group of [shared, other]) {
        const pos = group.map((q) => order.indexOf(q.id)).sort((x, y) => x - y)
        expect(pos[pos.length - 1] - pos[0]).toBe(group.length - 1)
      }
    }
  })

  it('ENG-13 unlocked options get a random permutation', () => {
    const four = makeQuestion({ id: 'four', options: ['a', 'b', 'c', 'd'] })
    const five = makeQuestion({ id: 'five', options: ['a', 'b', 'c', 'd', 'e'] })
    const fourOrders = new Set<string>()
    const fiveOrders = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) {
      const items = orderAndBuildItems(montenegro, [four, five], seededRng(seed))
      const f4 = items.find((i) => i.question_id === 'four')!
      const f5 = items.find((i) => i.question_id === 'five')!
      expect([...f4.option_order].sort()).toEqual([0, 1, 2, 3])
      expect([...f5.option_order].sort()).toEqual([0, 1, 2, 3, 4])
      expect(f4.response).toBeNull()
      expect(f4.flagged).toBe(false)
      fourOrders.add(f4.option_order.join())
      fiveOrders.add(f5.option_order.join())
    }
    expect(fourOrders.size).toBeGreaterThan(1)
    expect(fiveOrders.size).toBeGreaterThan(1)
  })

  it('ENG-14 locked options keep the file order', () => {
    const locked4 = makeQuestion({ id: 'l4', lock_options: true, options: ['a', 'b', 'c', 'd'] })
    const locked5 = makeQuestion({ id: 'l5', lock_options: true, options: ['a', 'b', 'c', 'd', 'e'] })
    for (let seed = 1; seed <= 10; seed++) {
      const items = orderAndBuildItems(montenegro, [locked4, locked5], seededRng(seed))
      expect(items.find((i) => i.question_id === 'l4')!.option_order).toEqual([0, 1, 2, 3])
      expect(items.find((i) => i.question_id === 'l5')!.option_order).toEqual([0, 1, 2, 3, 4])
    }
  })
})
