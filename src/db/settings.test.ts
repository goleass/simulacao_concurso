import { beforeEach, describe, expect, it } from 'vitest'
import { profiles } from '../data/bank'
import { db } from './db'
import { getSettings, stepFontSize, updateSettings } from './settings'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('settings', () => {
  it('returns defaults when no row exists', async () => {
    await db.settings.clear()
    expect(await getSettings()).toEqual({
      key: 'app',
      active_profile_id: profiles[0].id,
      theme: 'system',
      font_size: 16,
      official_only: false,
    })
  })

  it('persists every field across reopen', async () => {
    await updateSettings({
      active_profile_id: 'other-profile',
      theme: 'dark',
      font_size: 22,
      official_only: true,
    })
    db.close()
    await db.open()
    expect(await getSettings()).toEqual({
      key: 'app',
      active_profile_id: 'other-profile',
      theme: 'dark',
      font_size: 22,
      official_only: true,
    })
  })

  it('steps font size within bounds', () => {
    expect([14, 16, 18, 20].map((size) => stepFontSize(size, 1))).toEqual([16, 18, 20, 22])
    expect([16, 18, 20, 22].map((size) => stepFontSize(size, -1))).toEqual([14, 16, 18, 20])
    expect(stepFontSize(22, 1)).toBe(22)
    expect(stepFontSize(14, -1)).toBe(14)
  })

  it('updates only the patched fields', async () => {
    await updateSettings({ theme: 'light', official_only: true })
    await updateSettings({ font_size: 18 })
    expect(await getSettings()).toEqual({
      key: 'app',
      active_profile_id: profiles[0].id,
      theme: 'light',
      font_size: 18,
      official_only: true,
    })
  })

  it('creates the row when none exists', async () => {
    await db.settings.clear()
    await updateSettings({ theme: 'dark' })
    expect(await db.settings.count()).toBe(1)
    expect((await getSettings()).theme).toBe('dark')
  })

  it('rejects a font size outside the steps and keeps the stored value', async () => {
    await updateSettings({ font_size: 20 })
    await expect(updateSettings({ font_size: 17 })).rejects.toThrow('Invalid font size: 17')
    expect((await getSettings()).font_size).toBe(20)
  })
})
