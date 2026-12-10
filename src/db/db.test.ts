import { beforeEach, describe, expect, it } from 'vitest'
import { db, type Attempt } from './db'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('db schema', () => {
  it('opens simulado with four tables', () => {
    expect(db.name).toBe('simulado')
    expect(db.verno).toBe(1)
    expect(db.tables.map((t) => t.name).sort()).toEqual(['attempts', 'reviews', 'settings', 'stats'])
    expect(db.table('attempts').schema.primKey.keyPath).toBe('id')
    expect(db.table('stats').schema.primKey.keyPath).toBe('question_id')
    expect(db.table('reviews').schema.primKey.keyPath).toBe('question_id')
    expect(db.table('settings').schema.primKey.keyPath).toBe('key')
  })

  it('stores attempt with every field', async () => {
    const attempt: Attempt = {
      id: 'a1',
      profile_id: 'montenegro-2026-nutritionist',
      mode: 'full',
      started_at: 1_700_000_000_000,
      finished_at: null,
      remaining_s: 12600,
      items: [
        { question_id: 'q1', option_order: [2, 0, 1, 3], response: 1, flagged: true },
        { question_id: 'q2', option_order: [0, 1, 2, 3, 4], response: null, flagged: false },
      ],
      current_index: 1,
      warnings: ['Faltam 3 questões de Legislação Municipal'],
      result: null,
    }
    await db.attempts.put(attempt)
    expect(await db.attempts.get('a1')).toEqual(attempt)
    expect(Object.keys((await db.attempts.get('a1'))!).sort()).toEqual(
      [
        'current_index',
        'finished_at',
        'id',
        'items',
        'mode',
        'profile_id',
        'remaining_s',
        'result',
        'started_at',
        'warnings',
      ].sort(),
    )
  })

  it('creates default settings row on first open', async () => {
    expect(await db.settings.toArray()).toEqual([
      {
        key: 'app',
        active_profile_id: 'montenegro-2026-nutritionist',
        theme: 'system',
        font_size: 16,
        official_only: false,
      },
    ])
  })
})
