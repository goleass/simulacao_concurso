import { execSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? listFiles(path) : [path]
  })
}

describe('dist', () => {
  beforeAll(() => {
    if (!existsSync('dist/index.html')) {
      execSync('npm run build', { stdio: 'ignore' })
    }
  })

  it('contains index.html, manifest and service worker', () => {
    expect(existsSync('dist/index.html')).toBe(true)
    expect(existsSync('dist/manifest.webmanifest')).toBe(true)
    expect(existsSync('dist/sw.js')).toBe(true)
  })

  it('index.html is pt-BR and titled Simulados Nutri', () => {
    const html = readFileSync('dist/index.html', 'utf8')
    expect(html).toMatch(/<html[^>]*lang="pt-BR"/)
    expect(html).toContain('<title>Simulados Nutri</title>')
  })

  it('manifest is named Simulados Nutri', () => {
    const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'))
    expect(manifest.name).toBe('Simulados Nutri')
  })

  it('bundles nothing from exams or data/sources', () => {
    const files = listFiles('dist').map((file) => file.replaceAll('\\', '/'))
    expect(files.filter((f) => /(^|\/)exams(\/|$)/.test(f))).toEqual([])
    expect(files.filter((f) => f.includes('data/sources'))).toEqual([])
    expect(files.filter((f) => f.endsWith('.pdf'))).toEqual([])
  })
})
