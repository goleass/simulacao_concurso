import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../db/db'
import { updateSettings } from '../db/settings'
import { applyTheme, useTheme } from './theme'

// AD-007: these tests cover the enabled dark/system behaviour.
vi.mock('./themeFlag', () => ({ DARK_THEME_ENABLED: true }))

/** A controllable `matchMedia` for the dark-scheme query. */
const mockOs = (initiallyDark: boolean) => {
  const listeners = new Set<() => void>()
  const query = {
    matches: initiallyDark,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }
  window.matchMedia = ((q: string) => {
    expect(q).toBe('(prefers-color-scheme: dark)')
    return query
  }) as unknown as typeof window.matchMedia
  return {
    listeners,
    setDark: (dark: boolean) => {
      query.matches = dark
      listeners.forEach((listener) => listener())
    },
  }
}

const isDark = () => document.documentElement.classList.contains('dark')

beforeEach(async () => {
  document.documentElement.className = ''
  await db.delete()
  await db.open()
})

afterEach(() => {
  applyTheme('light')
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('applyTheme', () => {
  it('dark adds the dark class', () => {
    mockOs(false)
    applyTheme('dark')
    expect(isDark()).toBe(true)
  })

  it('light ignores dark OS preference', () => {
    const os = mockOs(true)
    applyTheme('dark')
    applyTheme('light')
    expect(isDark()).toBe(false)
    os.setDark(false)
    os.setDark(true)
    expect(isDark()).toBe(false)
    expect(os.listeners.size).toBe(0)
  })

  it('system follows live OS changes', () => {
    const os = mockOs(false)
    applyTheme('system')
    expect(isDark()).toBe(false)
    os.setDark(true)
    expect(isDark()).toBe(true)
    os.setDark(false)
    expect(isDark()).toBe(false)
  })

  it('system starts dark when the OS is dark', () => {
    mockOs(true)
    applyTheme('system')
    expect(isDark()).toBe(true)
  })

  it('choosing system twice keeps one OS listener', () => {
    const os = mockOs(false)
    applyTheme('system')
    applyTheme('system')
    expect(os.listeners.size).toBe(1)
  })
})

describe('useTheme', () => {
  it('applies the stored theme at start', async () => {
    mockOs(false)
    await updateSettings({ theme: 'dark' })
    renderHook(() => useTheme())
    await waitFor(() => expect(isDark()).toBe(true))
  })

  it('follows the OS when storage is unavailable', async () => {
    mockOs(true)
    vi.spyOn(db.settings, 'get').mockRejectedValue(new Error('IndexedDB is unavailable'))
    renderHook(() => useTheme())
    await waitFor(() => expect(isDark()).toBe(true))
    vi.restoreAllMocks()
  })
})
