import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { updateSettings } from '../db/settings'
import { applyTheme, useTheme } from './theme'
import { DARK_THEME_ENABLED } from './themeFlag'

// AD-007: runs with the flag at its default (false). The enabled behaviour is covered by theme.test.ts.
const isDark = () => document.documentElement.classList.contains('dark')

/** A controllable `matchMedia` for the dark-scheme query. */
const mockOs = (initiallyDark: boolean) => {
  const listeners = new Set<() => void>()
  const query = {
    matches: initiallyDark,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }
  window.matchMedia = (() => query) as unknown as typeof window.matchMedia
  return {
    listeners,
    setDark: (dark: boolean) => {
      query.matches = dark
      listeners.forEach((listener) => listener())
    },
  }
}

beforeEach(async () => {
  document.documentElement.className = ''
  await db.delete()
  await db.open()
})

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('dark theme disabled (AD-007)', () => {
  it('the flag defaults to false', () => {
    expect(DARK_THEME_ENABLED).toBe(false)
  })

  it('applyTheme never adds the dark class and removes a stale one', () => {
    mockOs(true)
    document.documentElement.classList.add('dark')
    applyTheme('dark')
    expect(isDark()).toBe(false)
    applyTheme('system')
    expect(isDark()).toBe(false)
  })

  it('ignores live OS preference changes', () => {
    const os = mockOs(false)
    applyTheme('system')
    os.setDark(true)
    expect(isDark()).toBe(false)
    expect(os.listeners.size).toBe(0)
  })

  it('useTheme stays light for a stored dark theme', async () => {
    mockOs(true)
    await updateSettings({ theme: 'dark' })
    renderHook(() => useTheme())
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(isDark()).toBe(false)
  })

  it('useTheme stays light for a stored system theme with a dark OS', async () => {
    const os = mockOs(true)
    await updateSettings({ theme: 'system' })
    renderHook(() => useTheme())
    await new Promise((resolve) => setTimeout(resolve, 50))
    os.setDark(true)
    await waitFor(() => expect(isDark()).toBe(false))
  })

  it('useTheme stays light when storage is unavailable and the OS is dark', async () => {
    mockOs(true)
    renderHook(() => useTheme())
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(isDark()).toBe(false)
  })
})
