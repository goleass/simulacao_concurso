import { beforeEach, describe, expect, it } from 'vitest'
import { applyTheme } from '@/app/theme'
import { db } from '@/db/db'
import { getSettings, updateSettings } from '@/db/settings'
import { validBackup } from './fixtures'
import { importBackup, parseBackup } from './import'

// AD-007: default flag (false). A stored/imported theme "dark" stays in the data but the app renders light.
beforeEach(async () => {
  document.documentElement.className = ''
  await db.delete()
  await db.open()
})

describe('backup with theme "dark" while the dark theme is disabled', () => {
  it('imports fine, keeps the stored theme and renders light', async () => {
    await updateSettings({ theme: 'dark' })
    // backups carry no settings, so the local theme survives the import
    const backup = validBackup()
    const parsed = parseBackup(JSON.stringify(backup))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    await importBackup(parsed.backup)
    const settings = await getSettings()
    expect(settings.theme).toBe('dark')
    applyTheme(settings.theme)
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
