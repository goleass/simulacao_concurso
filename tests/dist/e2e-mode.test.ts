import { execSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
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

const passage = (id: string) => ({ id, title: 'Título', content: 'Texto temporário.', source: 'Teste' })

const profile = (id: string) => ({
  id,
  name: 'Perfil temporário',
  board: 'FUNDATEC',
  duration_min: 60,
  min_total_points: 1,
  components: [{ subject: 'portuguese', name: 'Língua Portuguesa', questions: 1, points: 1, min_correct: 0 }],
})

function withTempFile(dir: string, id: string, content: unknown, run: () => void) {
  const existed = existsSync(dir)
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `tmp-${id}.json`)
  writeFileSync(file, JSON.stringify(content))
  try {
    run()
  } finally {
    rmSync(file, { force: true })
    if (!existed) rmSync(dir, { recursive: true, force: true })
  }
}

/** Plants one marker question, passage and profile in `root` (a bank directory) around `run`. */
function withMarkers(root: string, tag: string, run: () => void) {
  withTempFile(join(root, 'questions'), tag, [question(`${tag}-question`)], () =>
    withTempFile(join(root, 'passages'), tag, [passage(`${tag}-passage`)], () =>
      withTempFile(join(root, 'profiles'), tag, profile(`${tag}-profile`), run),
    ),
  )
}

describe('dist', () => {
  it('e2e mode bundles the fixture bank instead of data', () => {
    const out = mkdtempSync(join(tmpdir(), 'e2e-mode-'))
    try {
      withMarkers('e2e/fixtures/data', 'zz-fixture-marker', () =>
        withMarkers('data', 'zz-data-marker', () => build('e2e', out)),
      )
      const js = bundle(out)
      // questions and passages come from the fixture bank, never from data/
      expect(js).toContain('zz-fixture-marker-question')
      expect(js).toContain('zz-fixture-marker-passage')
      expect(js).not.toContain('zz-data-marker-question')
      expect(js).not.toContain('zz-data-marker-passage')
      // profiles still come from data/, never from the fixture bank
      expect(js).toContain('zz-data-marker-profile')
      expect(js).not.toContain('zz-fixture-marker-profile')
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 120_000)

  it('production build bundles nothing from e2e/fixtures', () => {
    const out = mkdtempSync(join(tmpdir(), 'prod-mode-'))
    try {
      withMarkers('e2e/fixtures/data', 'zz-fixture-marker2', () =>
        withMarkers('data', 'zz-data-marker2', () => build(null, out)),
      )
      const js = bundle(out)
      expect(js).toContain('zz-data-marker2-question')
      expect(js).toContain('zz-data-marker2-passage')
      expect(js).toContain('zz-data-marker2-profile')
      expect(js).not.toContain('zz-fixture-marker2')
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 120_000)
})
