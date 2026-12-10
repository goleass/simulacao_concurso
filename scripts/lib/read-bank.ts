import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { questionSchema, type Question } from '../../src/schemas/question'

export type Entry = { file: string; item: unknown }

export type Bank = {
  root: string
  questions: Entry[]
  passages: Entry[]
  topics: Entry[]
  profiles: Entry[]
  errors: string[]
}

/**
 * Reads raw JSON items with their file names. Questions and passages come from
 * `bankDir` (default `<root>/data`); topics and profiles always from `<root>/data`.
 */
export function readBank(root: string, bankDir = join(root, 'data')): Bank {
  const errors: string[] = []
  const name = (path: string) => relative(root, path)

  function readJson(path: string): unknown {
    try {
      return JSON.parse(readFileSync(path, 'utf8'))
    } catch (e) {
      errors.push(`${name(path)}: invalid JSON: ${(e as Error).message}`)
      return undefined
    }
  }

  function readList(path: string): Entry[] {
    const data = readJson(path)
    if (data === undefined) return []
    if (!Array.isArray(data)) {
      errors.push(`${name(path)}: file is not a list`)
      return []
    }
    return data.map((item) => ({ file: name(path), item }))
  }

  function jsonFiles(dir: string): string[] {
    if (!existsSync(dir)) return []
    return readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => join(dir, f))
  }

  const dataDir = join(root, 'data')
  const topicsFile = join(dataDir, 'topics.json')
  return {
    root,
    questions: jsonFiles(join(bankDir, 'questions')).flatMap(readList),
    passages: jsonFiles(join(bankDir, 'passages')).flatMap(readList),
    topics: existsSync(topicsFile) ? readList(topicsFile) : [],
    profiles: jsonFiles(join(dataDir, 'profiles')).flatMap((path) => {
      const data = readJson(path)
      return data === undefined ? [] : [{ file: name(path), item: data }]
    }),
    errors,
  }
}

/** Questions of a bank that pass the schema (invalid ones are reported by `checkBank`). */
export function validQuestions(bank: Bank): Question[] {
  return bank.questions.flatMap(({ item }) => {
    const parsed = questionSchema.safeParse(item)
    return parsed.success ? [parsed.data] : []
  })
}
