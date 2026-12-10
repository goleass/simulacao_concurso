import { beforeEach, describe, expect, it } from 'vitest'
import { makeStats } from '../engine/fixtures'
import { clearHistory } from './clearHistory'
import { db, type Attempt } from './db'
import { getSettings, updateSettings } from './settings'

const attempt = (id: string, finished_at: number | null): Attempt => ({
  id,
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: 1000,
  finished_at,
  remaining_s: 0,
  items: [],
  current_index: 0,
  warnings: [],
  result: null,
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('clearHistory', () => {
  it('empties history tables and keeps settings', async () => {
    await updateSettings({ theme: 'dark', font_size: 20, official_only: true })
    const settings = await getSettings()
    await db.attempts.bulkAdd([attempt('a', 2000), attempt('b', null)])
    await db.stats.bulkAdd([makeStats('q1'), makeStats('q2')])
    await db.reviews.bulkAdd([
      { question_id: 'q1', decision: 'approve', comment: '', date: '2026-12-01' },
      { question_id: 'q2', decision: 'problem', comment: 'x', date: '2026-12-02' },
    ])

    await clearHistory()

    expect(await db.attempts.count()).toBe(0)
    expect(await db.stats.count()).toBe(0)
    expect(await db.reviews.count()).toBe(0)
    expect(await db.settings.toArray()).toEqual([settings])
  })
})
