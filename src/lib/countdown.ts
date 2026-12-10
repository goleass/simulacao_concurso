/** Seconds left, from epoch-ms `startedAt` and `now`; never negative. */
export const remainingSeconds = (startedAt: number, durationMin: number, now: number): number =>
  Math.max(0, durationMin * 60 - Math.floor((now - startedAt) / 1000))

/** `H:MM:SS`, e.g. 12599 -> "3:29:59". */
export const formatCountdown = (seconds: number): string => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
