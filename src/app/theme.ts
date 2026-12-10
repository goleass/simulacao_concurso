import { useEffect } from 'react'
import { getSettings } from '../db/settings'
import type { Settings } from '../db/db'
import { DARK_THEME_ENABLED } from './themeFlag'

export type Theme = Settings['theme']

const DARK_QUERY = '(prefers-color-scheme: dark)'

let stopFollowing: (() => void) | null = null

/** Puts the `dark` class on `<html>` for `dark`, removes it for `light`, follows the OS for `system`. */
export const applyTheme = (requested: Theme): void => {
  stopFollowing?.()
  stopFollowing = null
  const root = document.documentElement
  // AD-007: with the dark theme disabled, every value renders light.
  const theme: Theme = DARK_THEME_ENABLED ? requested : 'light'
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
    getSettings()
      .then((settings) => settings.theme)
      // storage unavailable: follow the OS
      .catch((): Theme => 'system')
      .then((theme) => {
        if (!cancelled) applyTheme(theme)
      })
    return () => {
      cancelled = true
    }
  }, [])
}
