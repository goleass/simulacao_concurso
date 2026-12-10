import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readBank } from './read-bank'

function makeRoot(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'read-bank-'))
  for (const [name, content] of Object.entries(files)) {
    const path = join(root, name)
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, content)
  }
  return root
}

describe('read bank', () => {
  it('reports invalid JSON with the file name', () => {
    const root = makeRoot({ 'data/questions/broken.json': '[{"id": ' })
    const bank = readBank(root)
    expect(bank.questions).toEqual([])
    expect(bank.errors).toHaveLength(1)
    expect(bank.errors[0]).toContain('data/questions/broken.json')
    expect(bank.errors[0]).toMatch(/JSON/i)
  })

  it('reports a file that is not a list', () => {
    const root = makeRoot({
      'data/questions/object.json': '{"id": "a"}',
      'data/questions/ok.json': '[{"id": "b"}]',
    })
    const bank = readBank(root)
    expect(bank.errors).toHaveLength(1)
    expect(bank.errors[0]).toContain('data/questions/object.json')
    expect(bank.errors[0]).toContain('not a list')
    expect(bank.questions).toEqual([{ file: 'data/questions/ok.json', item: { id: 'b' } }])
  })
})
