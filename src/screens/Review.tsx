import { useEffect, useRef, useState, type PointerEvent } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Navigate, useNavigate, useParams } from 'react-router'
import { QuestionBody } from '@/components/QuestionBody'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { passages, questions } from '@/data/bank'
import { getAttempt } from '@/db/attempts'
import { db, type Attempt } from '@/db/db'
import { materialize } from '@/engine'
import { sourceLine } from '@/lib/sourceLine'

const SWIPE_MIN_PX = 60

export default function Review() {
  const { id = '', index: indexParam = '0' } = useParams()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [missing, setMissing] = useState(false)
  const [fontSize, setFontSize] = useState(16)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [found, settings] = await Promise.all([getAttempt(id), db.settings.get('app')])
      if (cancelled) return
      if (!found || found.finished_at === null) setMissing(true)
      else {
        setFontSize(settings?.font_size ?? 16)
        setAttempt(found)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  if (missing) return <Navigate to="/" replace />
  if (!attempt) return null
  const displayed = materialize(attempt.items, questions)
  const index = Number(indexParam)
  if (!Number.isInteger(index) || index < 0 || index >= displayed.length) {
    return <Navigate to={`/result/${id}`} replace />
  }
  const { item, question, options } = displayed[index]
  const passage = passages.find((p) => p.id === question.passage_id)
  const chosen = options.find((o) => o.index === item.response)

  const goTo = (next: number) => navigate(`/result/${id}/review/${next}`, { replace: true })
  const previous = () => index > 0 && goTo(index - 1)
  const next = () => index < displayed.length - 1 && goTo(index + 1)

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
    if (dx < 0) next()
    else previous()
  }

  return (
    <div
      data-testid="review-area"
      className="touch-pan-y"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 pt-4 pb-28">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Revisão</h1>
          <span>
            {index + 1} de {displayed.length}
          </span>
        </header>
        <QuestionBody key={question.id} question={question} passage={passage} item={item} fontSize={fontSize} review />
        <p className="font-medium">Sua resposta: {chosen ? chosen.letter : 'Em branco'}</p>
        <Card>
          <CardContent className="flex flex-col gap-3" style={{ fontSize }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{question.explanation}</ReactMarkdown>
            {question.references.length > 0 && (
              <ul aria-label="Referências" className="list-disc pl-5 text-sm">
                {question.references.map((reference) => (
                  <li key={reference}>{reference}</li>
                ))}
              </ul>
            )}
            <p className="text-sm text-muted-foreground">{sourceLine(question)}</p>
          </CardContent>
        </Card>
        <Button variant="outline" className="h-12" onClick={() => navigate(`/result/${id}`)}>
          Voltar ao resultado
        </Button>
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 gap-2 border-t bg-background p-2">
        <Button variant="outline" className="h-12" disabled={index === 0} onClick={previous}>
          Anterior
        </Button>
        <Button className="h-12" disabled={index === displayed.length - 1} onClick={next}>
          Próxima
        </Button>
      </footer>
    </div>
  )
}
