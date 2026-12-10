import { resolve } from 'node:path'
import { checkBank } from './lib/checks'
import { formatSubjectCoverage, subjectCoverage } from './lib/coverage'
import { readBank } from './lib/read-bank'

function option(name: string): string | undefined {
  const i = process.argv.indexOf(name)
  return i === -1 ? undefined : process.argv[i + 1]
}

const root = resolve(option('--root') ?? resolve(import.meta.dirname, '..'))
const bankDir = option('--bank')
const bank = readBank(root, bankDir ? resolve(bankDir) : undefined)
const { errors } = checkBank(bank)

for (const error of errors) console.error(error)
if (errors.length > 0) console.error(`validate: ${errors.length} error(s)`)
console.log(formatSubjectCoverage(subjectCoverage(bank)))
process.exitCode = errors.length > 0 ? 1 : 0
