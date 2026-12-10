import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { QuestionBody } from '@/components/QuestionBody'
import { QuestionTopBar } from '@/components/QuestionTopBar'
import { ShortageNotice } from '@/components/ShortageNotice'
import { Button } from '@/components/ui/button'
import { passages, profiles, questions } from '@/data/bank'
import { getAttempt, saveCurrentIndex, toggleFlag } from '@/db/attempts'
import { db } from '@/db/db'
import { remainingSeconds } from '@/lib/countdown'
import { finishAttempt } from '@/services/finishAttempt'
import { useAttemptStore } from '@/store/attemptStore'

const SWIPE_MIN_PX = 60

export default function Question() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const attempt = useAttemptStore((s) => s.attempt)
  const error = useAttemptStore((s) => s.error)
  const answer = useAttemptStore((s) => s.answer)
  const load = useAttemptStore((s) => s.load)
  const [ready, setReady] = useState(false)
  const [missing, setMissing] = useState(false)
  const [index, setIndex] = useState(0)
  const [fontSize, setFontSize] = useState(16)
  const [noticeDone, setNoticeDone] = useState(false)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)

  const profile = profiles.find((p) => p.id === attempt?.profile_id)
  const mode = attempt?.mode
  const startedAt = attempt?.started_at
  const durationMin = profile?.duration_min

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const found = await getAttempt(id)
      if (cancelled) return
      if (!found) {
        setMissing(true)
        return
      }
      const duration = profiles.find((p) => p.id === found.profile_id)?.duration_min ?? 0
      const expired =
        found.mode === 'full' &&
        found.finished_at === null &&
        remainingSeconds(found.started_at, duration, Date.now()) === 0
      if (found.finished_at !== null || expired) {
        if (expired) await finishAttempt(id, Date.now())
        if (!cancelled) navigate(`/result/${id}`, { replace: true })
        return
      }
      const settings = await db.settings.get('app')
      if (cancelled) return
      load(found)
      setIndex(found.current_index)
      setFontSize(settings?.font_size ?? 16)
      setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [id, navigate, load])

  // Countdown reaching 0 finishes the attempt; finishAttempt is idempotent.
  useEffect(() => {
    if (!ready || mode !== 'full' || startedAt === undefined || durationMin === undefined) return
    const timer = setInterval(() => {
      if (remainingSeconds(startedAt, durationMin, Date.now()) === 0) {
        clearInterval(timer)
        void finishAttempt(id, Date.now()).then(() =>
          navigate(`/result/${id}`, { replace: true }),
        )
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [ready, mode, startedAt, durationMin, id, navigate])

  if (missing) return <Navigate to="/" replace />
  if (!ready || !attempt || attempt.id !== id || !profile) return null

  // The stored shortage warnings show before question 1 until something is answered.
  const showNotice =
    !noticeDone &&
    attempt.warnings.length > 0 &&
    index === 0 &&
    attempt.items.every((i) => i.response === null)
  if (showNotice) {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
        <ShortageNotice warnings={attempt.warnings} onStart={() => setNoticeDone(true)} />
      </main>
    )
  }

  const total = attempt.items.length
  const item = attempt.items[index]
  const question = questions.find((q) => q.id === item.question_id)
  if (!question) return <Navigate to="/" replace />
  const passage = passages.find((p) => p.id === question.passage_id)
  const subjectName = profile.components.find((c) => c.subject === question.subject)?.name ?? ''

  const goTo = (next: number) => {
    setIndex(next)
    void saveCurrentIndex(id, next)
  }
  const openGrid = () => navigate(`/attempt/${id}/grid`, { replace: true })
  const next = () => (index === total - 1 ? openGrid() : goTo(index + 1))
  const previous = () => index > 0 && goTo(index - 1)

  const flag = async () => {
    await toggleFlag(id, index)
    const fresh = await getAttempt(id)
    if (fresh) load(fresh)
  }

  const onPointerDown = (e: PointerEvent) => {
    swipeStart.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e: PointerEvent) => {
    const start = swipeStart.current
    swipeStart.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return
    if (dx < 0 && index < total - 1) goTo(index + 1)
    else if (dx > 0) previous()
  }

  return (
    <div className="touch-pan-y" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      <QuestionTopBar
        mode={attempt.mode}
        startedAt={attempt.started_at}
        durationMin={profile.duration_min}
        position={index + 1}
        total={total}
        subjectName={subjectName}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
        onOpenGrid={openGrid}
      />
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 pt-28 pb-28">
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <QuestionBody
          key={item.question_id}
          question={question}
          passage={passage}
          item={item}
          fontSize={fontSize}
          onSelect={(displayed) => void answer(index, displayed)}
        />
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 gap-2 border-t bg-background p-2">
        <Button variant="outline" className="h-12" disabled={index === 0} onClick={previous}>
          Anterior
        </Button>
        <Button variant="outline" className="h-12" onClick={() => void flag()}>
          {item.flagged ? 'Desmarcar' : 'Marcar'}
        </Button>
        <Button className="h-12" onClick={next}>
          Próxima
        </Button>
      </footer>
    </div>
  )
}
