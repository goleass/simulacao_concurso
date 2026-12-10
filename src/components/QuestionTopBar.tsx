import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { db, type AttemptMode } from '@/db/db'
import { formatCountdown, remainingSeconds } from '@/lib/countdown'

const FONT_SIZES = [14, 16, 18, 20, 22]

interface Props {
  mode: AttemptMode
  startedAt: number
  durationMin: number
  position: number
  total: number
  subjectName: string
  fontSize: number
  onFontSizeChange: (size: number) => void
  onOpenGrid: () => void
}

export function QuestionTopBar({
  mode,
  startedAt,
  durationMin,
  position,
  total,
  subjectName,
  fontSize,
  onFontSizeChange,
  onOpenGrid,
}: Props) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (mode !== 'full') return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [mode])

  const step = async (direction: -1 | 1) => {
    const next = FONT_SIZES[FONT_SIZES.indexOf(fontSize) + direction]
    if (next === undefined) return
    await db.settings.update('app', { font_size: next })
    onFontSizeChange(next)
  }
  const atMin = fontSize <= FONT_SIZES[0]
  const atMax = fontSize >= FONT_SIZES[FONT_SIZES.length - 1]

  return (
    <header className="fixed inset-x-0 top-0 z-10 flex flex-col gap-1 border-b bg-background p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">
          {position} de {total}
        </span>
        {mode === 'full' && (
          <span className="font-mono text-lg font-bold" aria-label="Tempo restante">
            {formatCountdown(remainingSeconds(startedAt, durationMin, now))}
          </span>
        )}
        <div className="flex items-center gap-1">
          <Button variant="outline" className="size-12" disabled={atMin} onClick={() => step(-1)}>
            A−
          </Button>
          <Button variant="outline" className="size-12" disabled={atMax} onClick={() => step(1)}>
            A+
          </Button>
          <Button variant="outline" className="h-12 min-w-12" onClick={onOpenGrid}>
            Grade
          </Button>
        </div>
      </div>
      <p className="truncate text-sm text-muted-foreground">{subjectName}</p>
    </header>
  )
}
