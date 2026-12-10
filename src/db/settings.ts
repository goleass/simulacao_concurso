import { profiles } from '../data/bank'
import { db, type Settings } from './db'

export const FONT_SIZES = [14, 16, 18, 20, 22] as const

const DEFAULT_FONT_SIZE = 16

export const defaults = (): Settings => ({
  key: 'app',
  active_profile_id: profiles[0].id,
  theme: 'system',
  font_size: DEFAULT_FONT_SIZE,
  official_only: false,
})

/** The `app` settings row, or the defaults when it does not exist. */
export const getSettings = async (): Promise<Settings> => ({
  ...defaults(),
  ...(await db.settings.get('app')),
})

export const updateSettings = async (patch: Partial<Omit<Settings, 'key'>>): Promise<Settings> => {
  if (patch.font_size !== undefined && !(FONT_SIZES as readonly number[]).includes(patch.font_size)) {
    throw new Error(`Invalid font size: ${patch.font_size}`)
  }
  return db.transaction('rw', db.settings, async () => {
    const next = { ...(await getSettings()), ...patch }
    await db.settings.put(next)
    return next
  })
}

/** One step up (+1) or down (-1) through `FONT_SIZES`, stopping at the ends. */
export const stepFontSize = (current: number, direction: 1 | -1): number => {
  const index = (FONT_SIZES as readonly number[]).indexOf(current)
  const from = index === -1 ? FONT_SIZES.indexOf(DEFAULT_FONT_SIZE) : index
  return FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, from + direction))]
}
