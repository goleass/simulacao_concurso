import { describe, expect, it } from 'vitest'
import { pickFamilies } from './families'
import { makeQuestion, makeStats, seededRng } from './fixtures'
import type { StatsMap } from './types'

const seeds = Array.from({ length: 30 }, (_, i) => i + 1)
const ids = (qs: { id: string }[]) => qs.map((q) => q.id)

describe('families', () => {
  it('ENG-05 at most one question per family', () => {
    const bank = [
      makeQuestion({ id: 'a1', family: 'A' }),
      makeQuestion({ id: 'a2', family: 'A' }),
      makeQuestion({ id: 'a3', family: 'A' }),
      makeQuestion({ id: 'b1', family: 'B' }),
      makeQuestion({ id: 'b2', family: 'B' }),
      makeQuestion({ id: 'c1', family: 'C' }),
    ]
    for (const seed of seeds) {
      const picked = pickFamilies(bank, {}, 10, seededRng(seed))
      expect(picked.map((q) => q.family).sort()).toEqual(['A', 'B', 'C'])
    }
    expect(pickFamilies(bank, {}, 2, seededRng(1))).toHaveLength(2)
    expect(pickFamilies(bank, {}, 0, seededRng(1))).toEqual([])
  })

  it('ENG-06 avoids the last seen member of a family', () => {
    const bank = [
      makeQuestion({ id: 'x', family: 'F' }),
      makeQuestion({ id: 'y', family: 'F' }),
      makeQuestion({ id: 'z', family: 'F' }),
      makeQuestion({ id: 'solo', family: 'S' }),
      makeQuestion({ id: 'p', family: 'P' }),
      makeQuestion({ id: 'q', family: 'P' }),
    ]
    const stats: StatsMap = {
      x: makeStats('x', { last_seen_at: 100 }),
      y: makeStats('y', { last_seen_at: 300 }),
      z: makeStats('z', { last_seen_at: 200 }),
      solo: makeStats('solo', { last_seen_at: 999 }),
      p: makeStats('p', { last_seen_at: 50 }),
    }
    const seen = new Set<string>()
    for (const seed of seeds) {
      const picked = ids(pickFamilies(bank, stats, 10, seededRng(seed)))
      expect(picked).not.toContain('y')
      expect(picked).not.toContain('p')
      expect(picked).toContain('solo')
      expect(picked).toContain('q')
      seen.add(picked.find((id) => id === 'x' || id === 'z')!)
    }
    // both remaining members are reachable
    expect([...seen].sort()).toEqual(['x', 'z'])
  })

  it('ENG-07 priority bands never seen then mistakes then oldest', () => {
    const bank = ['n1', 'n2', 'm1', 's30', 's10', 's20'].map((id) => makeQuestion({ id }))
    const stats: StatsMap = {
      m1: makeStats('m1', { in_mistakes: true, last_seen_at: 999 }),
      s30: makeStats('s30', { last_seen_at: 30 }),
      s10: makeStats('s10', { last_seen_at: 10 }),
      s20: makeStats('s20', { last_seen_at: 20 }),
    }
    const firstNever = new Set<string>()
    for (const seed of seeds) {
      const all = ids(pickFamilies(bank, stats, 6, seededRng(seed)))
      expect(all.slice(0, 2).sort()).toEqual(['n1', 'n2'])
      expect(all.slice(2)).toEqual(['m1', 's10', 's20', 's30'])
      firstNever.add(all[0])
      // count cuts after the bands: 3 -> both never seen plus the mistakes family
      expect(ids(pickFamilies(bank, stats, 3, seededRng(seed))).slice(2)).toEqual(['m1'])
    }
    expect([...firstNever].sort()).toEqual(['n1', 'n2'])

    // family level: the band comes from the seen members, the pick from the not-latest ones
    const families = [
      makeQuestion({ id: 'n1', family: 'N' }),
      // B: mistake on a non-latest member -> mistakes band; b2 is latest seen, so b1 is picked
      makeQuestion({ id: 'b1', family: 'B' }),
      makeQuestion({ id: 'b2', family: 'B' }),
      // O: one seen member, one never seen -> not never-seen; oldest band at last_seen 20
      makeQuestion({ id: 'o1', family: 'O' }),
      makeQuestion({ id: 'o2', family: 'O' }),
      makeQuestion({ id: 'x1', family: 'X' }),
    ]
    const familyStats: StatsMap = {
      b1: makeStats('b1', { in_mistakes: true, last_seen_at: 10 }),
      b2: makeStats('b2', { last_seen_at: 900 }),
      o1: makeStats('o1', { last_seen_at: 20 }),
      x1: makeStats('x1', { last_seen_at: 30 }),
    }
    for (const seed of seeds) {
      expect(ids(pickFamilies(families, familyStats, 4, seededRng(seed)))).toEqual([
        'n1',
        'b1',
        'o2',
        'x1',
      ])
    }
  })

  it('ENG-07 all-seen families still fill from the oldest-seen band', () => {
    const bank = ['a', 'b', 'c'].map((id) => makeQuestion({ id }))
    const stats: StatsMap = {
      a: makeStats('a', { last_seen_at: 300 }),
      b: makeStats('b', { last_seen_at: 100 }),
      c: makeStats('c', { last_seen_at: 200 }),
    }
    expect(ids(pickFamilies(bank, stats, 3, seededRng(1)))).toEqual(['b', 'c', 'a'])
    expect(ids(pickFamilies(bank, stats, 2, seededRng(1)))).toEqual(['b', 'c'])
  })
})
