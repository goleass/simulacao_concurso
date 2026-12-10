import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('repo', () => {
  it('gitignore excludes node_modules, dist and exam PDFs', () => {
    const lines = readFileSync('.gitignore', 'utf8')
      .split('\n')
      .map((line) => line.trim())
    expect(lines).toContain('node_modules/')
    expect(lines).toContain('dist/')
    expect(lines).toContain('exams/**/*.pdf')
  })

  it('raw PDFs moved to exams/_raw', () => {
    expect(readdirSync('exams/_raw')).toHaveLength(16)
    expect(existsSync('docs/_raw')).toBe(false)
  })

  it('shadcn is initialised', () => {
    expect(existsSync('components.json')).toBe(true)
    expect(existsSync('src/components/ui/button.tsx')).toBe(true)
    expect(readFileSync('src/lib/utils.ts', 'utf8')).toMatch(/export (\{ cn \}|function cn)/)
  })
})
