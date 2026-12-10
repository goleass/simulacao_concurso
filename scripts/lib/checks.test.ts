import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkBank } from './checks'
import { readBank } from './read-bank'

const errorsOf = (fixture: string) => checkBank(readBank(join('scripts/fixtures', fixture))).errors

describe('checks', () => {
  it('reports schema failure with file, id and field', () => {
    const errors = errorsOf('schema-failure')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('data/questions/bank.json')
    expect(errors[0]).toContain('bad-1')
    expect(errors[0]).toContain('answer')

    // passage, profile and topic entries fail the same way
    const others = errorsOf('schema-failure-other')
    expect(others).toHaveLength(3)
    // topics have no id: the locator is the position in the file (second entry)
    expect(others.find((e) => e.includes('data/topics.json'))).toContain('topic #2: name')
    expect(others.find((e) => e.includes('data/passages/bank.json'))).toContain('p-bad: content')
    const profile = others.find((e) => e.includes('data/profiles/profile.json'))
    expect(profile).toContain('bad-profile: components.0.min_correct')
  })

  it('reports duplicated id with both files', () => {
    const errors = errorsOf('duplicate-id')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('"q1"')
    expect(errors[0]).toContain('data/questions/bank.json')
    expect(errors[0]).toContain('data/questions/other.json')
  })

  it('reports unknown subject-topic pair', () => {
    const errors = errorsOf('unknown-topic')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('q2')
    expect(errors[0]).toContain('(computing, nope)')
  })

  it('accepts questions of general_knowledge and other_municipal_law with their own topics', () => {
    expect(errorsOf('extra-subjects')).toEqual([])
  })

  it('rejects a general_knowledge question using a topic of other_municipal_law', () => {
    const errors = errorsOf('extra-subjects-mismatch')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('q2')
    expect(errors[0]).toContain('(general_knowledge, organic_law_other)')
  })

  it('reports missing passage', () => {
    const errors = errorsOf('missing-passage')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('q1')
    expect(errors[0]).toContain('passage_id "ghost"')
  })

  it('reports original whose family differs from id', () => {
    const errors = errorsOf('family-differs')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('q1')
    expect(errors[0]).toContain('family "other"')
  })

  it('reports variation with missing or foreign source.of', () => {
    const errors = errorsOf('variation-source')
    expect(errors).toHaveLength(2)
    expect(errors.find((e) => e.includes('v-missing'))).toContain('source.of "ghost"')
    expect(errors.find((e) => e.includes('v-foreign'))).toContain('source.of "q2"')
  })

  it('reports family with mixed subjects', () => {
    const errors = errorsOf('mixed-family-subject')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('family "q1"')
    expect(errors[0]).toContain('portuguese')
    expect(errors[0]).toContain('computing')
  })

  it('reports missing image file', () => {
    const missing = errorsOf('missing-image')
    expect(missing).toHaveLength(1)
    expect(missing[0]).toContain('q1')
    expect(missing[0]).toContain('public/img/ghost.png')

    // empty image and a directory are not files; a real file is accepted
    const errors = errorsOf('image-rules')
    expect(errors).toHaveLength(3)
    expect(errors.find((e) => e.includes(': empty:'))).toContain('image')
    expect(errors.find((e) => e.includes(': dir:'))).toContain('image file missing: public/img')
    expect(errors.find((e) => e.includes(': ghost:'))).toContain('public/img/ghost.png')
    expect(errors.some((e) => e.includes(': ok:'))).toBe(false)
  })

  it('reports profile subject without topics', () => {
    const errors = errorsOf('profile-no-topics')
    expect(errors.some((e) => e.includes('fixture-profile') && e.includes('"computing"'))).toBe(true)
  })

  it('accepts empty passages when none is referenced', () => {
    const bank = readBank('scripts/fixtures/clean')
    expect(bank.passages).toEqual([])
    expect(checkBank(bank).errors).toEqual([])
  })

  it('accepts a clean bank', () => {
    expect(errorsOf('clean')).toEqual([])
  })
})
