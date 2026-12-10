import type { Rng } from './types'

/** Random source backed by `crypto.getRandomValues`: Uint32 / 2^32, in [0, 1). */
export const defaultRng = (): Rng => () => {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] / 2 ** 32
}

/** Integer in [0, n). */
export const randomInt = (rng: Rng, n: number): number => Math.floor(rng() * n)

/** Fisher-Yates over a copy of `array`. */
export const shuffle = <T>(array: readonly T[], rng: Rng): T[] => {
  const out = [...array]
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
