import { useEffect } from 'react'
import { getSettings } from '../db/settings'
import type { Settings } from '../db/db'

export type Theme = Settings['theme']

const DARK_QUERY = '(prefers-color-scheme: dark)'

let stopFollowing: (() => void) | null = null

/** Puts the `dark` class on `<html>` for `dark`, removes it for `light`, follows the OS for `system`. */
export const applyTheme = (theme: Theme): void => {
  stopFollowing?.()
  stopFollowing = null
  const root = document.documentElement
  if (theme !== 'system') {
    root.classList.toggle('dark', theme === 'dark')
    return
  }
  const query = window.matchMedia?.(DARK_QUERY)
  if (!query) {
    root.classList.remove('dark')
    return
  }
  const sync = () => root.classList.toggle('dark', query.matches)
  sync()
  query.addEventListener('change', sync)
  stopFollowing = () => query.removeEventListener('change', sync)
}

/** Applies the stored theme once, at app start. */
export const useTheme = (): void => {
  useEffect(() => {
    let cancelled = false
    getSettings().then((settings) => {
      if (!cancelled) applyTheme(settings.theme)
    })
    return () => {
      cancelled = true
    }
  }, [])
}
