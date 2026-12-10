import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { passages, profiles, questions } from './bank'

const countItems = (dir: string) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .reduce((n, f) => n + (JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as unknown[]).length, 0)

describe('bank', () => {
  it('loads every question, passage and profile file', () => {
    expect(questions).toHaveLength(countItems('data/questions'))
    expect(passages).toHaveLength(countItems('data/passages'))
    const profileFiles = readdirSync('data/profiles').filter((f) => f.endsWith('.json'))
    expect(profileFiles.length).toBeGreaterThan(0)
    expect(profiles).toHaveLength(profileFiles.length)
    expect(profiles.map((p) => p.id)).toContain('montenegro-2026-nutritionist')
  })
})
