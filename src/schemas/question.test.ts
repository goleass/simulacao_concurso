import { describe, expect, it } from 'vitest'
import { questionSchema } from './question'

const valid = {
  id: 'ev26-36',
  family: 'ev26-36',
  subject: 'specific_knowledge',
  topic: 'pnae',
  format: 'statements',
  passage_id: null,
  stem: 'Analise as assertivas sobre o PNAE.',
  image: null,
  options: ['Apenas I.', 'Apenas II.', 'Apenas I e III.', 'Apenas II e III.', 'I, II e III.'],
  answer: 2,
  lock_options: true,
  explanation: 'A assertiva II está errada.',
  references: ['Resolução CD/FNDE nº 06/2020'],
  source: {
    type: 'official',
    board: 'FUNDATEC',
    agency: 'Pref. Estrela Velha/RS',
    year: 2026,
    role: 'Nutricionista',
    number: 36,
    answer_key: 'final',
  },
  status: 'official',
  updated_at: '2026-12-10',
}

const generated = {
  ...valid,
  source: { type: 'generated' },
  status: 'reviewed',
}

const ok = (q: unknown) => questionSchema.safeParse(q).success

describe('question schema', () => {
  it('accepts a valid question', () => {
    expect(ok(valid)).toBe(true)
    expect(ok(generated)).toBe(true)
    expect(ok({ ...valid, options: ['a', 'b', 'c', 'd'], answer: 3 })).toBe(true)
    expect(
      ok({
        ...generated,
        id: 'ev26-36-v1',
        source: { type: 'variation', of: 'ev26-36' },
      }),
    ).toBe(true)
  })

  it('accepts the general_knowledge and other_municipal_law subjects and rejects unknown ones', () => {
    expect(ok({ ...valid, subject: 'general_knowledge', topic: 'current_affairs' })).toBe(true)
    expect(ok({ ...valid, subject: 'other_municipal_law', topic: 'codes_other' })).toBe(true)
    expect(ok({ ...valid, subject: 'unknown_subject' })).toBe(false)
  })

  it('rejects option counts outside 4 to 5', () => {
    expect(ok({ ...valid, options: ['a', 'b', 'c'], answer: 0 })).toBe(false)
    expect(ok({ ...valid, options: ['a', 'b', 'c', 'd', 'e', 'f'], answer: 0 })).toBe(false)
    expect(ok({ ...valid, options: [], answer: 0 })).toBe(false)
  })

  it('rejects an empty option', () => {
    expect(ok({ ...valid, options: ['a', '', 'c', 'd'], answer: 0 })).toBe(false)
  })

  it('rejects an answer index out of range', () => {
    expect(ok({ ...valid, answer: 5 })).toBe(false)
    expect(ok({ ...valid, options: ['a', 'b', 'c', 'd'], answer: 4 })).toBe(false)
    expect(ok({ ...valid, answer: -1 })).toBe(false)
    expect(ok({ ...valid, answer: 1.5 })).toBe(false)
  })

  it('rejects unknown format, status and source type', () => {
    expect(ok({ ...valid, format: 'essay' })).toBe(false)
    expect(ok({ ...valid, status: 'published' })).toBe(false)
    expect(ok({ ...generated, source: { type: 'invented' } })).toBe(false)
    for (const format of ['multiple_choice', 'true_false', 'statements', 'matching']) {
      expect(ok({ ...valid, format })).toBe(true)
    }
    for (const status of ['reviewed', 'draft', 'voided']) {
      expect(ok({ ...generated, status })).toBe(true)
    }
  })

  it('rejects a variation without source.of', () => {
    expect(ok({ ...generated, source: { type: 'variation' } })).toBe(false)
  })

  it('rejects answer_key on a non-official source', () => {
    expect(ok({ ...generated, source: { type: 'generated', answer_key: 'final' } })).toBe(false)
    expect(
      ok({ ...generated, source: { type: 'variation', of: 'x', answer_key: 'preliminary' } }),
    ).toBe(false)
  })

  it('rejects official status without an official answer key', () => {
    expect(ok({ ...valid, source: { ...valid.source, answer_key: undefined } })).toBe(false)
    expect(ok({ ...valid, source: { ...valid.source, answer_key: 'inferred' } })).toBe(false)
    expect(ok({ ...valid, source: { type: 'generated' } })).toBe(false)
    expect(ok({ ...valid, source: { ...valid.source, answer_key: 'preliminary' } })).toBe(true)
    // an inferred key is accepted on a non-official status
    expect(ok({ ...valid, status: 'draft', source: { ...valid.source, answer_key: 'inferred' } })).toBe(true)
  })

  it('rejects each missing required field', () => {
    const required = [
      'id', 'family', 'subject', 'topic', 'format', 'passage_id', 'stem', 'image',
      'options', 'answer', 'lock_options', 'explanation', 'references', 'source',
      'status', 'updated_at',
    ]
    for (const field of required) {
      const copy: Record<string, unknown> = { ...valid }
      delete copy[field]
      expect(ok(copy), field).toBe(false)
    }
    expect(ok({ ...valid, explanation: '' })).toBe(false)
    expect(ok({ ...valid, subject: 'history' })).toBe(false)
    expect(ok({ ...valid, passage_id: 'p1', image: 'img/a.png' })).toBe(true)
    for (const bad of ['2026-13-45', '2026-02-30', '2026-00-10']) {
      expect(ok({ ...valid, updated_at: bad }), bad).toBe(false)
    }
    expect(ok({ ...valid, updated_at: '2028-02-29' })).toBe(true)
    expect(ok({ ...valid, image: '' })).toBe(false)
  })

  it('rejects a malformed updated_at', () => {
    for (const bad of ['2026-1-5', '10/12/2026', '2026-12-10T00:00:00Z', 'today', '']) {
      expect(ok({ ...valid, updated_at: bad }), bad).toBe(false)
    }
  })
})
