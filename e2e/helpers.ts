/// <reference lib="dom" />
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

interface BankQuestion {
  id: string
  subject: string
  status: string
  stem: string
  options: string[]
  answer: number
}

export const PROFILE_NAME = 'Montenegro/RS 2026 — Nutricionista'

export const bank: BankQuestion[] = JSON.parse(
  readFileSync('e2e/fixtures/data/questions/bank.json', 'utf8'),
)

const eligible = bank.filter((q) => q.status === 'reviewed' || q.status === 'official')
const subjectOrder = [
  'portuguese',
  'municipal_law_montenegro',
  'specific_law',
  'computing',
  'logical_reasoning',
  'specific_knowledge',
]

/** Eligible fixture questions in profile subject order. */
export const orderedQuestions: BankQuestion[] = subjectOrder.flatMap((s) =>
  eligible.filter((q) => q.subject === s),
)

export interface SeedItem {
  question_id: string
  option_order: number[]
  response: number | null
  flagged: boolean
}

export interface SeedAttempt {
  id: string
  profile_id: string
  mode: 'full' | 'mini'
  started_at: number
  finished_at: number | null
  remaining_s: number
  items: SeedItem[]
  current_index: number
  warnings: string[]
  result: unknown
}

export const seedItem = (question_id: string, overrides: Partial<SeedItem> = {}): SeedItem => ({
  question_id,
  option_order: [0, 1, 2, 3],
  response: null,
  flagged: false,
  ...overrides,
})

/** An in-progress attempt over the first `size` fixture questions, in profile subject order. */
export const seedAttempt = (
  size: number,
  overrides: Partial<SeedAttempt> = {},
  itemOverrides: Record<number, Partial<SeedItem>> = {},
): SeedAttempt => ({
  id: 'seeded-attempt',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: 1_800_000_000_000,
  finished_at: null,
  remaining_s: 0,
  items: orderedQuestions.slice(0, size).map((q, i) => seedItem(q.id, itemOverrides[i])),
  current_index: 0,
  warnings: [],
  result: null,
  ...overrides,
})

/** Opens Home and waits until the app has created its database. */
export const openHome = async (page: Page) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
}

const withDb = <T>(page: Page, run: string, arg?: unknown): Promise<T> =>
  page.evaluate(
    ({ run, arg }) =>
      new Promise<T>((resolve, reject) => {
        const open = indexedDB.open('simulado')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const database = open.result
          const fn = new Function('database', 'arg', `return (${run})(database, arg)`)
          Promise.resolve(fn(database, arg)).then(
            (value) => {
              database.close()
              resolve(value as T)
            },
            (error) => {
              database.close()
              reject(error)
            },
          )
        }
      }),
    { run, arg },
  )

export const readAttempts = (page: Page) =>
  withDb<SeedAttempt[]>(
    page,
    `(database) => new Promise((resolve, reject) => {
      const req = database.transaction('attempts').objectStore('attempts').getAll()
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })`,
  )

export const readSettings = (page: Page) =>
  withDb<{ font_size: number; official_only: boolean }>(
    page,
    `(database) => new Promise((resolve, reject) => {
      const req = database.transaction('settings').objectStore('settings').get('app')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })`,
  )

export const putAttempt = (page: Page, attempt: SeedAttempt) =>
  withDb<void>(
    page,
    `(database, attempt) => new Promise((resolve, reject) => {
      const tx = database.transaction('attempts', 'readwrite')
      tx.objectStore('attempts').put(attempt)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })`,
    attempt,
  )

export interface SeedStats {
  question_id: string
  seen: number
  correct: number
  wrong: number
  last_seen_at: number
  correct_streak: number
  in_mistakes: boolean
}

/** A question the notebook holds: wrong once, streak 0. */
export const notebookStats = (question_id: string): SeedStats => ({
  question_id,
  seen: 1,
  correct: 0,
  wrong: 1,
  last_seen_at: 1_700_000_000_000,
  correct_streak: 0,
  in_mistakes: true,
})

export const putStats = (page: Page, rows: SeedStats[]) =>
  withDb<void>(
    page,
    `(database, rows) => new Promise((resolve, reject) => {
      const tx = database.transaction('stats', 'readwrite')
      rows.forEach((row) => tx.objectStore('stats').put(row))
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })`,
    rows,
  )

export const readStats = (page: Page) =>
  withDb<SeedStats[]>(
    page,
    `(database) => new Promise((resolve, reject) => {
      const req = database.transaction('stats').objectStore('stats').getAll()
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })`,
  )

export const updateSettings = (page: Page, patch: Record<string, unknown>) =>
  withDb<void>(
    page,
    `(database, patch) => new Promise((resolve, reject) => {
      const tx = database.transaction('settings', 'readwrite')
      const store = tx.objectStore('settings')
      const get = store.get('app')
      get.onsuccess = () => store.put({ ...get.result, ...patch })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })`,
    patch,
  )

/** Opens Home, writes the attempt to IndexedDB and reloads so the app sees it. */
export const seedAndOpenHome = async (page: Page, attempt: SeedAttempt) => {
  await openHome(page)
  await putAttempt(page, attempt)
  await page.reload()
  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
}

/** Collects console errors and uncaught exceptions for a final assertion. */
export const trackErrors = (page: Page) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}
