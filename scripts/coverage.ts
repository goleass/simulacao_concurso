import { resolve } from 'node:path'
import {
  formatSubjectCoverage,
  formatTopicCoverage,
  subjectCoverage,
  topicCoverage,
} from './lib/coverage'
import { readBank } from './lib/read-bank'

const i = process.argv.indexOf('--root')
const root = resolve(i === -1 ? resolve(import.meta.dirname, '..') : process.argv[i + 1])
const bank = readBank(root)

console.log(formatTopicCoverage(topicCoverage(bank)))
console.log()
console.log(formatSubjectCoverage(subjectCoverage(bank)))
