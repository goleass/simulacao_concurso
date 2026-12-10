import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultRng, shuffle } from './shuffle'

const seq = (...values: number[]) => {
  let i = 0
  return () => values[i++]
}

describe('shuffle', () => {
  afterEach(() => vi.restoreAllMocks())

  it('ENG-16 Fisher-Yates driven by the injected rng', () => {
    // Fisher-Yates from the end: i=3 j=floor(.5*4)=2, i=2 j=floor(0*3)=0, i=1 j=floor(.9*2)=1
    const input = ['a', 'b', 'c', 'd']
    const out = shuffle(input, seq(0.5, 0, 0.9))
    expect(out).toEqual(['d', 'b', 'a', 'c'])
    expect(input).toEqual(['a', 'b', 'c', 'd'])
    expect(out).not.toBe(input)
  })

  it('ENG-16 defaultRng draws from crypto.getRandomValues in [0, 1)', () => {
    const spy = vi.spyOn(crypto, 'getRandomValues')
    const draws = [0x80000000, 0, 0xffffffff]
    spy.mockImplementation(((arr: Uint32Array) => {
      arr[0] = draws.shift()!
      return arr
    }) as never)
    const rng = defaultRng()
    expect(rng()).toBe(0.5)
    expect(rng()).toBe(0)
    const max = rng()
    expect(max).toBe(0xffffffff / 2 ** 32)
    expect(max).toBeLessThan(1)
    expect(spy).toHaveBeenCalledTimes(3)
  })
})
