import { describe, expect, it } from 'vitest'
import { makeQuestion } from '../engine/fixtures'
import { sourceLine } from './sourceLine'

describe('sourceLine', () => {
  it('formats an official source', () => {
    const q = makeQuestion({
      id: 'q',
      source: {
        type: 'official',
        board: 'FUNDATEC',
        agency: 'Pref. Estrela Velha/RS',
        year: 2026,
        number: 36,
      },
    })
    expect(sourceLine(q)).toBe('FUNDATEC · Pref. Estrela Velha/RS · 2026 · questão 36')
  })

  it('labels variation and generated sources', () => {
    const variation = makeQuestion({ id: 'v', source: { type: 'variation', of: 'q1' } })
    const generated = makeQuestion({ id: 'g', source: { type: 'generated' } })
    expect(sourceLine(variation)).toBe('Variação de questão oficial')
    expect(sourceLine(generated)).toBe('Questão inédita (gerada por IA)')
  })

  it('skips the parts an official source does not have', () => {
    const q = makeQuestion({ id: 'q', source: { type: 'official', board: 'FUNDATEC', year: 2026 } })
    expect(sourceLine(q)).toBe('FUNDATEC · 2026')
  })
})
