import { useRef, type PointerEvent } from 'react'

const SWIPE_MIN_PX = 60

/**
 * Horizontal swipe detection shared by the question and review screens. Call it before any early
 * return, then spread `swipe(onLeft, onRight)` on the swipeable element.
 */
export function useSwipe() {
  const start = useRef<{ x: number; y: number } | null>(null)

  return (onLeft: () => void, onRight: () => void) => ({
    onPointerDown: (e: PointerEvent) => {
      start.current = { x: e.clientX, y: e.clientY }
    },
    onPointerUp: (e: PointerEvent) => {
      const from = start.current
      start.current = null
      if (!from) return
      const dx = e.clientX - from.x
      const dy = e.clientY - from.y
      if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return
      if (dx < 0) onLeft()
      else onRight()
    },
  })
}
