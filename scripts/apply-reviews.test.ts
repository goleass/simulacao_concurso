import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const FIXTURE = 'scripts/fixtures/apply-reviews'
const A = 'data/questions/a.json'
const B = 'data/questions/b.json'

const dayOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function tempBank() {
  const root = mkdtempSync(join(tmpdir(), 'apply-reviews-'))
  cpSync(FIXTURE, root, { recursive: true })
  return root
}

const read = (root: string, file: string) => readFileSync(join(root, file), 'utf8')

type Decision = { question_id: string; decision: string; comment: string; date: string }
const review = (question_id: string, decision: 'approve' | 'problem', comment = ''): Decision => ({
  question_id,
  decision,
  comment,
  date: '2026-12-10',
})

function exportFile(root: string, reviews: unknown) {
  const path = join(root, 'export.json')
  writeFileSync(path, JSON.stringify({ exported_at: '2026-12-10T12:00:00.000Z', reviews }))
  return path
}

function run(root: string, exportPath: string) {
  const r = spawnSync('node_modules/.bin/tsx', ['scripts/apply-reviews.ts', exportPath, '--root', root], {
    encoding: 'utf8',
  })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

describe('apply-reviews', () => {
  it('STD-23 approve turns draft into reviewed dated today', () => {
    const root = tempBank()
    const before = JSON.parse(read(root, A))
    const r = run(root, exportFile(root, [review('d1', 'approve'), review('d3', 'approve')]))
    expect(r.code).toBe(0)
    const a = JSON.parse(read(root, A))
    expect(a[0]).toEqual({ ...before[0], status: 'reviewed', updated_at: dayOf(new Date()) })
    expect(a[1]).toEqual(before[1])
    expect(a[2]).toEqual(before[2])
    const b = JSON.parse(read(root, B))
    expect(b[1].id).toBe('d3')
    expect(b[1].status).toBe('reviewed')
    expect(b[1].updated_at).toBe(dayOf(new Date()))
  })

  it('STD-24 problem leaves question unchanged and prints comment', () => {
    const root = tempBank()
    const [a, b] = [read(root, A), read(root, B)]
    const r = run(root, exportFile(root, [review('d2', 'problem', 'Gabarito errado')]))
    expect(r.code).toBe(0)
    expect(read(root, A)).toBe(a)
    expect(read(root, B)).toBe(b)
    expect(r.out).toContain(`problem d2 ${A}: Gabarito errado`)
  })

  it('STD-25 approve on non-draft prints already status', () => {
    const root = tempBank()
    const [a, b] = [read(root, A), read(root, B)]
    const r = run(root, exportFile(root, [review('o1', 'approve'), review('r1', 'approve')]))
    expect(r.code).toBe(0)
    expect(read(root, A)).toBe(a)
    expect(read(root, B)).toBe(b)
    expect(r.out).toContain('o1: already official')
    expect(r.out).toContain('r1: already reviewed')
  })

  it('STD-25 re-applying an export changes nothing the second time', () => {
    const root = tempBank()
    const file = exportFile(root, [review('d1', 'approve')])
    run(root, file)
    const applied = read(root, A)
    const r = run(root, file)
    expect(r.code).toBe(0)
    expect(read(root, A)).toBe(applied)
    expect(r.out).toContain('d1: already reviewed')
    expect(r.out).toContain('approved: 0, flagged: 0, skipped: 1, unknown: 0')
  })

  it('STD-26 unknown id reported and others applied', () => {
    const root = tempBank()
    const r = run(root, exportFile(root, [review('nope', 'approve'), review('d1', 'approve')]))
    expect(r.code).toBe(0)
    expect(r.out).toContain('nope: unknown id')
    expect(JSON.parse(read(root, A))[0].status).toBe('reviewed')
  })

  const bad: Record<string, (root: string) => string> = {
    'not JSON': (root) => {
      const p = join(root, 'export.json')
      writeFileSync(p, '{"reviews": [')
      return p
    },
    'missing reviews': (root) => {
      const p = join(root, 'export.json')
      writeFileSync(p, JSON.stringify({ exported_at: '2026-12-10T12:00:00.000Z' }))
      return p
    },
    'unknown decision': (root) =>
      exportFile(root, [review('d1', 'approve'), { ...review('d3', 'approve'), decision: 'maybe' }]),
    'bad date': (root) => exportFile(root, [review('d1', 'approve'), { ...review('d3', 'approve'), date: '10/12/2026' }]),
    'empty id': (root) => exportFile(root, [review('d1', 'approve'), review('', 'approve')]),
    'missing file': (root) => join(root, 'absent.json'),
  }
  for (const [name, makeFile] of Object.entries(bad)) {
    it(`STD-27 invalid export exits 1 without writing: ${name}`, () => {
      const root = tempBank()
      const [a, b] = [read(root, A), read(root, B)]
      const r = run(root, makeFile(root))
      expect(r.code).toBe(1)
      expect(r.err).not.toBe('')
      expect(read(root, A)).toBe(a)
      expect(read(root, B)).toBe(b)
    })
  }

  it('STD-27 broken bank file exits 1 without writing', () => {
    const root = tempBank()
    writeFileSync(join(root, B), '[{"id": ')
    const a = read(root, A)
    const r = run(root, exportFile(root, [review('d1', 'approve')]))
    expect(r.code).toBe(1)
    expect(r.err).toContain(B)
    expect(read(root, A)).toBe(a)
    expect(existsSync(join(root, B))).toBe(true)
  })

  it('STD-40 invalid question exits 1 without writing: schema error in another file', () => {
    const root = tempBank()
    const b = JSON.parse(read(root, B))
    b[0].answer = 9
    writeFileSync(join(root, B), `${JSON.stringify(b, null, 2)}\n`)
    const [a, bBefore] = [read(root, A), read(root, B)]
    const r = run(root, exportFile(root, [review('d1', 'approve')]))
    expect(r.code).toBe(1)
    expect(r.err).toContain(B)
    expect(r.err).toContain('r1')
    expect(read(root, A)).toBe(a)
    expect(read(root, B)).toBe(bBefore)
  })

  it('STD-40 invalid question exits 1 without writing: null item', () => {
    const root = tempBank()
    const a = JSON.parse(read(root, A))
    writeFileSync(join(root, A), `${JSON.stringify([a[0], null, ...a.slice(1)], null, 2)}\n`)
    const [aBefore, b] = [read(root, A), read(root, B)]
    const r = run(root, exportFile(root, [review('d1', 'approve')]))
    expect(r.code).toBe(1)
    expect(r.err).toContain(A)
    expect(read(root, A)).toBe(aBefore)
    expect(read(root, B)).toBe(b)
  })

  it('STD-28 applied file differs only in status and updated_at', () => {
    const root = tempBank()
    const before = read(root, A)
    run(root, exportFile(root, [review('d1', 'approve')]))
    const expected = before.replace(
      '"status": "draft",\n    "updated_at": "2026-01-15"\n  },\n  {\n    "id": "o1"',
      `"status": "reviewed",\n    "updated_at": "${dayOf(new Date())}"\n  },\n  {\n    "id": "o1"`,
    )
    expect(expected).not.toBe(before)
    expect(read(root, A)).toBe(expected)
  })

  it('STD-28 untouched file is not rewritten', () => {
    const root = tempBank()
    const b = read(root, B)
    // same content, different formatting: a rewrite would normalise it
    writeFileSync(join(root, B), JSON.stringify(JSON.parse(b)))
    const compact = read(root, B)
    run(root, exportFile(root, [review('d1', 'approve')]))
    expect(read(root, B)).toBe(compact)
  })

  it('STD-29 prints decision counts', () => {
    const root = tempBank()
    const r = run(
      root,
      exportFile(root, [
        review('d1', 'approve'),
        review('d2', 'approve'),
        review('d3', 'approve'),
        review('o1', 'problem', 'Texto confuso'),
        review('r1', 'problem', 'Gabarito errado'),
        review('o1', 'approve'),
        review('ghost-1', 'approve'),
        review('ghost-2', 'approve'),
        review('ghost-3', 'problem', 'x'),
        review('ghost-4', 'problem', 'y'),
      ]),
    )
    expect(r.code).toBe(0)
    expect(r.out).toContain('approved: 3, flagged: 2, skipped: 1, unknown: 4')
  })

  it('STD-28 applied bank passes validate', () => {
    const root = tempBank()
    const file = exportFile(root, [review('d1', 'approve'), review('d3', 'approve'), review('ghost', 'approve')])
    const apply = spawnSync('npm', ['run', '--silent', 'apply-reviews', '--', file, '--root', root], { encoding: 'utf8' })
    expect(apply.status).toBe(0)
    expect(JSON.parse(read(root, A))[0].status).toBe('reviewed')
    const validate = spawnSync('npm', ['run', '--silent', 'validate', '--', '--root', root], { encoding: 'utf8' })
    expect(validate.stderr).toBe('')
    expect(validate.status).toBe(0)
  })
})
