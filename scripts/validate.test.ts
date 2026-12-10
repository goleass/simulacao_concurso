import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

function validate(...args: string[]) {
  const r = spawnSync('node_modules/.bin/tsx', ['scripts/validate.ts', ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

describe('validate cli', () => {
  it('exits 0 on a clean fixture bank', () => {
    const r = validate('--root', 'scripts/fixtures/clean')
    expect(r.err).toBe('')
    expect(r.code).toBe(0)
  })

  it('exits 1 and names the item on a broken fixture bank', () => {
    const r = validate('--root', 'scripts/fixtures/schema-failure')
    expect(r.code).toBe(1)
    expect(r.err).toContain('data/questions/bank.json')
    expect(r.err).toContain('bad-1')
    expect(r.err).toContain('answer')
  })

  it('exits 0 when every subject is below its minimum', () => {
    const r = validate('--root', 'scripts/fixtures/clean')
    expect(r.code).toBe(0)
    const rows = r.out.split('\n').filter((l) => /eligible \(min \d+, goal \d+\)/.test(l))
    expect(rows).toHaveLength(6)
    expect(r.out).toContain('portuguese: 1 eligible (min 20, goal 40)')
    expect(r.out).toContain('computing: 1 eligible (min 15, goal 30)')
  })

  it('passes on the e2e fixture bank', () => {
    const r = validate('--bank', 'e2e/fixtures/data')
    expect(r.err).toBe('')
    expect(r.code).toBe(0)
    const eligible = [...r.out.matchAll(/: (\d+) eligible/g)].map((m) => Number(m[1]))
    expect(eligible).toHaveLength(6)
    expect(eligible.reduce((a, b) => a + b, 0)).toBe(41)
  })
})
