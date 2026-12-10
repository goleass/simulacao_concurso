import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { buildExport, listReviews, saveReview } from './reviews'

const DAY = new Date(2026, 11, 9, 23, 30) // local 2026-12-09, late evening

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('reviews repository', () => {
  it('STD-15 approve saves approve decision with empty comment', async () => {
    await saveReview('q1', 'approve', 'ignored text', DAY)

    expect(await listReviews()).toEqual([
      { question_id: 'q1', decision: 'approve', comment: '', date: '2026-12-09' },
    ])
  })

  it('STD-17 problem saves decision with comment', async () => {
    await saveReview('q1', 'problem', 'Gabarito errado', DAY)

    expect(await db.reviews.get('q1')).toEqual({
      question_id: 'q1',
      decision: 'problem',
      comment: 'Gabarito errado',
      date: '2026-12-09',
    })
  })

  it('STD-17 a problem with a blank comment is rejected and writes nothing', async () => {
    await expect(saveReview('q1', 'problem', '   ', DAY)).rejects.toThrow()

    expect(await db.reviews.count()).toBe(0)
  })

  it('STD-18 second review replaces the first', async () => {
    await saveReview('q1', 'problem', 'Erro', new Date(2026, 11, 8))
    await saveReview('q2', 'approve', '', new Date(2026, 11, 8))

    await saveReview('q1', 'approve', '', DAY)

    const rows = await listReviews()
    expect(rows).toEqual([
      { question_id: 'q1', decision: 'approve', comment: '', date: '2026-12-09' },
      { question_id: 'q2', decision: 'approve', comment: '', date: '2026-12-08' },
    ])
  })

  it('STD-21 export holds the file name, exported_at and every review', async () => {
    await saveReview('q1', 'approve', '', DAY)
    await saveReview('q2', 'problem', 'Texto confuso', DAY)

    const { filename, body } = await buildExport(DAY)

    expect(filename).toBe('reviews-2026-12-09.json')
    expect(body).toEqual({
      exported_at: DAY.toISOString(),
      reviews: [
        { question_id: 'q1', decision: 'approve', comment: '', date: '2026-12-09' },
        { question_id: 'q2', decision: 'problem', comment: 'Texto confuso', date: '2026-12-09' },
      ],
    })
  })

  it('STD-21 export of an empty table has no reviews', async () => {
    const { body } = await buildExport(DAY)

    expect(body.reviews).toEqual([])
  })
})
