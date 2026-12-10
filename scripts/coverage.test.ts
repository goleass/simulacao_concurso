import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('coverage cli', () => {
  it('prints a row for every topic and every subject', () => {
    const r = spawnSync('node_modules/.bin/tsx', ['scripts/coverage.ts'], { encoding: 'utf8' })
    expect(r.status).toBe(0)
    const topics = JSON.parse(readFileSync('data/topics.json', 'utf8')) as {
      subject: string
      topic: string
    }[]
    expect(topics.length).toBeGreaterThan(50)
    for (const { subject, topic } of topics) {
      expect(r.stdout, `${subject}/${topic}`).toMatch(
        new RegExp(`^${subject}/${topic}: \\d+ eligible, \\d+ draft$`, 'm'),
      )
    }
    const subjectRows = r.stdout.split('\n').filter((l) => /^\w+: \d+ eligible \(min \d+, goal \d+\)$/.test(l))
    expect(subjectRows).toHaveLength(6)
  })
})
