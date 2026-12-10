import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = 'src/engine'
const sources = readdirSync(dir)
  .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
  .map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }))

const forbiddenImport = /(?:from|import|require\()\s*['"](react|react-dom|dexie)(\/[^'"]*)?['"]/
const forbiddenGlobal = /\b(window|document)\b/

describe('purity', () => {
  it('ENG-41 engine has no UI or storage imports', () => {
    expect(sources.map((s) => s.name)).toContain('assemble.ts')
    const offenders = sources
      .filter((s) => forbiddenImport.test(s.text) || forbiddenGlobal.test(s.text))
      .map((s) => s.name)
    expect(offenders).toEqual([])
  })
})
