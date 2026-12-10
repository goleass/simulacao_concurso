import { execSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)],
  )
}

const bundle = (outDir: string) =>
  listFiles(outDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n')

const question = (id: string) => ({
  id,
  family: id,
  subject: 'portuguese',
  topic: 'syntax',
  format: 'multiple_choice',
  passage_id: null,
  stem: 'Pergunta temporária?',
  image: null,
  options: ['A', 'B', 'C', 'D'],
  answer: 0,
  lock_options: false,
  explanation: 'Resposta A.',
  references: [],
  source: { type: 'generated' },
  status: 'reviewed',
  updated_at: '2026-12-09',
})

function build(mode: string | null, outDir: string) {
  const flag = mode ? `--mode ${mode}` : ''
  execSync(`npx vite build ${flag} --outDir ${outDir} --emptyOutDir`, { stdio: 'ignore' })
}

function withTempQuestion(dir: string, id: string, run: () => void) {
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `tmp-${id}.json`)
  writeFileSync(file, JSON.stringify([question(id)]))
  try {
    run()
  } finally {
    rmSync(file, { force: true })
  }
}

describe('dist', () => {
  it('e2e mode bundles the fixture bank instead of data', () => {
    const out = mkdtempSync(join(tmpdir(), 'e2e-mode-'))
    try {
      withTempQuestion('e2e/fixtures/data/questions', 'zz-fixture-marker', () =>
        withTempQuestion('data/questions', 'zz-data-marker', () => build('e2e', out)),
      )
      const js = bundle(out)
      expect(js).toContain('zz-fixture-marker')
      expect(js).not.toContain('zz-data-marker')
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 120_000)

  it('production build bundles nothing from e2e/fixtures', () => {
    const out = mkdtempSync(join(tmpdir(), 'prod-mode-'))
    try {
      withTempQuestion('e2e/fixtures/data/questions', 'zz-fixture-marker2', () =>
        withTempQuestion('data/questions', 'zz-data-marker2', () => build(null, out)),
      )
      const js = bundle(out)
      expect(js).toContain('zz-data-marker2')
      expect(js).not.toContain('zz-fixture-marker2')
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 120_000)
})
