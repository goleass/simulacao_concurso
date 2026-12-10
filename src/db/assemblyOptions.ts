import type { EngineSettings } from '../engine/types'
import { getSettings } from './settings'

/** The engine options every assembly takes, read from the stored settings. */
export const getAssemblyOptions = async (): Promise<EngineSettings> => ({
  officialOnly: (await getSettings()).official_only,
})
