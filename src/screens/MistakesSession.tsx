import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { QuestionBody } from '@/components/QuestionBody'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { passages, questions } from '@/data/bank'
import { getAttempt, saveResponse } from '@/db/attempts'
import { db, type Attempt } from '@/db/db'
import { finishAttempt } from '@/db/finishAttempt'
import { SAVE_ERROR } from '@/store/attemptStore'

/** Same rule as the score: a voided question counts as correct. */
const isCorrect = (attempt: Attempt, index: number) => {
  const item = attempt.items[index]
  const question = questions.find((q) => q.id === item.question_id)
  return question !== undefined && (question.status === 'voided' || item.response === question.answer)
}

export default function MistakesSession() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [missing, setMissing] = useState(false)
  const [index, setIndex] = useState(0)
  const [fontSize, setFontSize] = useState(16)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [found, settings] = await Promise.all([getAttempt(id), db.settings.get('app')])
      if (cancelled) return
      if (!found || found.mode !== 'mistakes') {
        setMissing(true)
        return
      }
      setFontSize(settings?.font_size ?? 16)
      // every item answered but not finished yet: reopen on the last one, next to "Ver resumo"
      const firstOpen = found.items.findIndex((i) => i.response === null)
      setIndex(firstOpen === -1 ? found.items.length - 1 : firstOpen)
      setAttempt(found)
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  if (missing) return <Navigate to="/" replace />
  if (!attempt) return null

  const finish = async () => {
    await finishAttempt(id, Date.now())
    const finished = await getAttempt(id)
    if (finished) setAttempt(finished)
  }

  if (attempt.finished_at !== null) {
    const answered = attempt.items.map((_, i) => i).filter((i) => attempt.items[i].response !== null)
    const hits = answered.filter((i) => isCorrect(attempt, i)).length
    return (
      <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
        <h1 className="text-2xl font-bold">Sessão encerrada</h1>
        <p className="text-3xl font-bold">
          {hits} de {answered.length} {answered.length === 1 ? 'acerto' : 'acertos'}
        </p>
        <div className="flex flex-col gap-2">
          <Button className="h-12" onClick={() => navigate(`/result/${id}/review/0`)}>
            Revisar questões
          </Button>
          <Button asChild variant="outline" className="h-12">
            <Link to="/mistakes">Caderno de erros</Link>
          </Button>
        </div>
      </main>
    )
  }

  const total = attempt.items.length
  const item = attempt.items[index]
  const question = questions.find((q) => q.id === item.question_id)
  if (!question) return <Navigate to="/" replace />
  const passage = passages.find((p) => p.id === question.passage_id)
  const answered = item.response !== null
  const voided = question.status === 'voided'
  const correct = isCorrect(attempt, index)
  const alertTitle = voided ? 'Anulada' : correct ? 'Correta' : 'Incorreta'
  const alertText = voided
    ? 'Questões anuladas contam como acerto.'
    : correct
      ? 'Você acertou esta questão.'
      : 'A alternativa correta está destacada.'

  const answer = async (displayed: number) => {
    if (answered) return
    const response = item.option_order[displayed]
    try {
      await saveResponse(id, index, response)
    } catch {
      setError(SAVE_ERROR)
      return
    }
    setError(null)
    const items = attempt.items.map((it, i) => (i === index ? { ...it, response } : it))
    setAttempt({ ...attempt, items })
  }

  return (
    <div>
      <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 pt-4 pb-28">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Refazer erros</h1>
          <span>
            {index + 1} de {total}
          </span>
        </header>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <QuestionBody
          key={question.id}
          question={question}
          passage={passage}
          item={item}
          fontSize={fontSize}
          review={answered}
          onSelect={(displayed) => void answer(displayed)}
        />
        {answered && (
          <>
            <Alert variant={correct ? 'default' : 'destructive'}>
              <AlertTitle>{alertTitle}</AlertTitle>
              <AlertDescription>{alertText}</AlertDescription>
            </Alert>
            <Card>
              <CardContent style={{ fontSize }}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{question.explanation}</ReactMarkdown>
              </CardContent>
            </Card>
          </>
        )}
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 gap-2 border-t bg-background p-2">
        <Button
          variant="outline"
          className="h-12"
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
        >
          Anterior
        </Button>
        <Button variant="outline" className="h-12" onClick={() => void finish()}>
          Encerrar
        </Button>
        {index === total - 1 ? (
          <Button className="h-12" disabled={!answered} onClick={() => void finish()}>
            Ver resumo
          </Button>
        ) : (
          <Button className="h-12" onClick={() => setIndex(index + 1)}>
            Próxima
          </Button>
        )}
      </footer>
    </div>
  )
}
