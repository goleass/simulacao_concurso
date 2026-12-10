import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const run = (...args: string[]) =>
  spawnSync('node_modules/.bin/tsx', ['scripts/coverage.ts', ...args], { encoding: 'utf8' })

type Q = { subject: string; topic: string; status: string }

describe('coverage cli', () => {
  it('prints a row for every topic and every subject', () => {
    const r = run()
    expect(r.status).toBe(0)
    const topics = JSON.parse(readFileSync('data/topics.json', 'utf8')) as {
      subject: string
      topic: string
    }[]
    expect(topics.length).toBeGreaterThan(50)
    const questions = readdirSync('data/questions')
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(`data/questions/${f}`, 'utf8')) as Q[])
    const eligible = (q: Q) => q.status === 'official' || q.status === 'reviewed'

    // one row per topic, with the real counts, zeros included
    const lines = r.stdout.split('\n')
    expect(lines.filter((l) => /^\w+\/\w+: /.test(l))).toHaveLength(topics.length)
    for (const { subject, topic } of topics) {
      const own = questions.filter((q) => q.subject === subject && q.topic === topic)
      const e = own.filter(eligible).length
      const d = own.filter((q) => q.status === 'draft').length
      expect(lines, `${subject}/${topic}`).toContain(`${subject}/${topic}: ${e} eligible, ${d} draft`)
    }

    // one row per subject, with the FND-29 minimum and goal
    const goals: Record<string, [number, number]> = {
      specific_knowledge: [60, 150],
      specific_law: [40, 80],
      portuguese: [20, 40],
      logical_reasoning: [15, 30],
      computing: [15, 30],
      municipal_law_montenegro: [15, 30],
    }
    for (const [subject, [min, goal]] of Object.entries(goals)) {
      const n = questions.filter((q) => q.subject === subject && eligible(q)).length
      expect(lines, subject).toContain(`${subject}: ${n} eligible (min ${min}, goal ${goal})`)
    }
    expect(lines.filter((l) => /^\w+: \d+ eligible \(min \d+, goal \d+\)$/.test(l))).toHaveLength(6)
  })

  it('AD-006 prints topic rows for the new subjects but no minimum row for them', () => {
    const r = run()
    const lines = r.stdout.split('\n')
    expect(lines.filter((l) => l.startsWith('general_knowledge/'))).toHaveLength(3)
    expect(lines.filter((l) => l.startsWith('other_municipal_law/'))).toHaveLength(4)
    expect(lines.filter((l) => /^(general_knowledge|other_municipal_law): /.test(l))).toEqual([])
  })

  it('prints exact rows for a fixture bank', () => {
    const r = run('--root', 'scripts/fixtures/coverage')
    expect(r.status).toBe(0)
    expect(r.stdout).toBe(
      [
        'portuguese/syntax: 3 eligible, 1 draft',
        'portuguese/punctuation: 0 eligible, 0 draft',
        'computing/email: 0 eligible, 1 draft',
        '',
        'specific_knowledge: 0 eligible (min 60, goal 150)',
        'specific_law: 0 eligible (min 40, goal 80)',
        'portuguese: 3 eligible (min 20, goal 40)',
        'logical_reasoning: 0 eligible (min 15, goal 30)',
        'computing: 0 eligible (min 15, goal 30)',
        'municipal_law_montenegro: 0 eligible (min 15, goal 30)',
        '',
      ].join('\n'),
    )
  })
})
