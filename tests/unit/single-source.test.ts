import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    if (e.isDirectory()) return e.name === 'fixtures' ? [] : listFiles(path)
    return /\.(ts|tsx)$/.test(e.name) ? [path] : []
  })
}

const ruleDefinition =
  /\bz\.(object|string|number|boolean|enum|union|literal|record|tuple|discriminatedUnion|custom|coerce)\b|\.(refine|superRefine)\(/

describe('single source', () => {
  it('no zod schema defined outside src/schemas', () => {
    const files = ['src', 'scripts', 'e2e', 'tests']
      .flatMap(listFiles)
      .filter((f) => !f.startsWith(join('src', 'schemas')) && !f.endsWith('single-source.test.ts'))
    expect(files.length).toBeGreaterThan(5)
    const offenders = files.filter((f) => ruleDefinition.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })
})
