import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { questionSchema } from '../src/schemas/question'
import { reviewExportSchema } from '../src/schemas/review-export'
import { readBank } from './lib/read-bank'

function fail(message: string): never {
  console.error(`apply-reviews: ${message}`)
  process.exit(1)
}

function option(name: string): string | undefined {
  const i = process.argv.indexOf(name)
  return i === -1 ? undefined : process.argv[i + 1]
}

const today = (() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})()

const exportPath = process.argv[2]
if (!exportPath || exportPath.startsWith('--')) fail('usage: apply-reviews <export.json> [--root <dir>]')

// Validate everything before the first write.
let raw: unknown
try {
  raw = JSON.parse(readFileSync(exportPath, 'utf8'))
} catch (e) {
  fail(`${exportPath}: cannot read as JSON: ${(e as Error).message}`)
}
const parsed = reviewExportSchema.safeParse(raw)
if (!parsed.success) {
  fail(
    `${exportPath}: not a review export: ${parsed.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ')}`,
  )
}

const root = resolve(option('--root') ?? resolve(import.meta.dirname, '..'))
const bank = readBank(root)
if (bank.errors.length > 0) fail(bank.errors.join('\n'))

// Every question of every file must pass the schema before any write: a file is rewritten whole,
// so an invalid item (even in a file the decisions never touch) would otherwise ship unnoticed.
const invalid = bank.questions.flatMap(({ file, item }, i) => {
  const parsed = questionSchema.safeParse(item)
  return parsed.success
    ? []
    : [
        `${file}: invalid question${
          typeof (item as { id?: unknown } | null)?.id === 'string' ? ` ${(item as { id: string }).id}` : ` #${i}`
        }: ${parsed.error.issues.map((e) => `${e.path.join('.') || '(root)'}: ${e.message}`).join('; ')}`,
      ]
})
if (invalid.length > 0) fail(invalid.join('\n'))

type Item = Record<string, unknown>
const byId = new Map<string, { file: string; item: Item }>()
const lists = new Map<string, Item[]>()
for (const { file, item } of bank.questions) {
  lists.set(file, [...(lists.get(file) ?? []), item as Item])
  const id = (item as Item).id as string
  if (!byId.has(id)) byId.set(id, { file, item: item as Item })
}

const counts = { approved: 0, flagged: 0, skipped: 0, unknown: 0 }
const touched = new Set<string>()
for (const { question_id: id, decision, comment } of parsed.data.reviews) {
  const found = byId.get(id)
  if (!found) {
    counts.unknown++
    console.log(`${id}: unknown id`)
  } else if (decision === 'problem') {
    counts.flagged++
    console.log(`problem ${id} ${found.file}: ${comment}`)
  } else if (found.item.status !== 'draft') {
    counts.skipped++
    console.log(`${id}: already ${String(found.item.status)}`)
  } else {
    found.item.status = 'reviewed'
    found.item.updated_at = today
    counts.approved++
    touched.add(found.file)
  }
}

for (const file of touched) {
  writeFileSync(join(root, file), `${JSON.stringify(lists.get(file), null, 2)}\n`)
}
console.log(
  `approved: ${counts.approved}, flagged: ${counts.flagged}, skipped: ${counts.skipped}, unknown: ${counts.unknown}`,
)
