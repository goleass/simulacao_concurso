import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)],
  )
}

describe('dist', () => {
  it('new question file is bundled without code change', () => {
    const id = 'zz-new-file-marker'
    const file = 'data/questions/tmp-new-file.json'
    const out = mkdtempSync(join(tmpdir(), 'new-file-'))
    const question = {
      id,
      family: id,
      subject: 'computing',
      topic: 'email',
      format: 'multiple_choice',
      passage_id: null,
      stem: 'Pergunta temporária?',
      image: null,
      options: ['A', 'B', 'C', 'D'],
      answer: 1,
      lock_options: false,
      explanation: 'Resposta B.',
      references: [],
      source: { type: 'generated' },
      status: 'reviewed',
      updated_at: '2026-12-09',
    }
    try {
      writeFileSync(file, JSON.stringify([question]))
      execSync(`npx vite build --outDir ${out} --emptyOutDir`, { stdio: 'ignore' })
      const js = listFiles(out)
        .filter((f) => f.endsWith('.js'))
        .map((f) => readFileSync(f, 'utf8'))
        .join('\n')
      expect(js).toContain(id)
    } finally {
      rmSync(file, { force: true })
      rmSync(out, { recursive: true, force: true })
    }
  }, 120_000)
})
