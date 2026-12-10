import { beforeEach, describe, expect, it } from 'vitest'
import { makeQuestion, makeStats } from '../engine/fixtures'
import type { Question } from '../schemas/question'
import { db } from './db'
import { getNotebook } from './mistakes'

const bank: Question[] = [
  makeQuestion({ id: 'p1', subject: 'portuguese', status: 'official' }),
  makeQuestion({ id: 'p2', subject: 'portuguese', status: 'reviewed' }),
  makeQuestion({ id: 'c1', subject: 'computing', status: 'official' }),
  makeQuestion({ id: 'c2', subject: 'computing', status: 'draft' }),
  makeQuestion({ id: 'c3', subject: 'computing', status: 'official' }),
]

const inNotebook = (...ids: string[]) =>
  db.stats.bulkPut(ids.map((id) => makeStats(id, { in_mistakes: true, correct_streak: 0 })))

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('getNotebook', () => {
  it('counts eligible notebook questions and per subject', async () => {
    await inNotebook('p1', 'p2', 'c1')
    // c3 was seen but left the notebook
    await db.stats.put(makeStats('c3', { in_mistakes: false }))

    const notebook = await getNotebook(bank, { officialOnly: false })

    expect(notebook.questions.map((q) => q.id).sort()).toEqual(['c1', 'p1', 'p2'])
    expect(notebook.count).toBe(3)
    expect(notebook.bySubject).toEqual({ portuguese: 2, computing: 1 })
  })

  it('excludes an id missing from the bank', async () => {
    await inNotebook('p1', 'gone')

    const notebook = await getNotebook(bank, { officialOnly: false })

    expect(notebook.questions.map((q) => q.id)).toEqual(['p1'])
    expect(notebook.count).toBe(1)
    expect(notebook.bySubject).toEqual({ portuguese: 1 })
  })

  it('excludes a draft question', async () => {
    await inNotebook('c1', 'c2')

    const notebook = await getNotebook(bank, { officialOnly: false })

    expect(notebook.questions.map((q) => q.id)).toEqual(['c1'])
    expect(notebook.bySubject).toEqual({ computing: 1 })
  })

  it('excludes non-official questions when only official is on', async () => {
    await inNotebook('p1', 'p2')

    const notebook = await getNotebook(bank, { officialOnly: true })

    expect(notebook.questions.map((q) => q.id)).toEqual(['p1'])
    expect(notebook.count).toBe(1)
    expect(notebook.bySubject).toEqual({ portuguese: 1 })
  })

  it('excludes missing and ineligible questions', async () => {
    // gone: missing from the bank; c2: draft; p2: reviewed (ineligible when only official is on)
    await inNotebook('p1', 'p2', 'c1', 'c2', 'gone')

    const all = await getNotebook(bank, { officialOnly: false })
    expect(all.questions.map((q) => q.id).sort()).toEqual(['c1', 'p1', 'p2'])
    expect(all.count).toBe(3)
    expect(all.bySubject).toEqual({ portuguese: 2, computing: 1 })

    const official = await getNotebook(bank, { officialOnly: true })
    expect(official.questions.map((q) => q.id).sort()).toEqual(['c1', 'p1'])
    expect(official.count).toBe(2)
    expect(official.bySubject).toEqual({ portuguese: 1, computing: 1 })
  })
})
