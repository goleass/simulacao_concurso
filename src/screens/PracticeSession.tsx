import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link, Navigate, useParams } from 'react-router'
import { QuestionBody } from '@/components/QuestionBody'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { passages, questions } from '@/data/bank'
import { getAttempt } from '@/db/attempts'
import { db, type Attempt } from '@/db/db'
import type { PercentScore } from '@/engine/types'
import { answerPractice, endPractice, type PracticeSummary } from '@/study/practice'
import { SAVE_ERROR } from '@/store/attemptStore'

const summaryOf = (attempt: Attempt): PracticeSummary => {
  const { overall } = attempt.result as PercentScore
  return { answered: overall.total, correct: overall.correct }
}

export default function PracticeSession() {
  const { id = '' } = useParams()
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [summary, setSummary] = useState<PracticeSummary | null>(null)
  const [missing, setMissing] = useState(false)
  const [index, setIndex] = useState(0)
  const [fontSize, setFontSize] = useState(16)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [found, settings] = await Promise.all([getAttempt(id), db.settings.get('app')])
      if (cancelled) return
      if (!found || found.mode !== 'practice') {
        setMissing(true)
        return
      }
      setFontSize(settings?.font_size ?? 16)
      // reopen on the first unanswered question, or the last one when all are answered
      const firstOpen = found.items.findIndex((i) => i.response === null)
      setIndex(firstOpen === -1 ? found.items.length - 1 : firstOpen)
      setSummary(found.finished_at !== null ? summaryOf(found) : null)
      setAttempt(found)
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  if (missing) return <Navigate to="/" replace />
  if (!attempt) return null

  const finish = async () => {
    setSummary(await endPractice(id))
  }

  if (summary) {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
        <h1 className="text-2xl font-bold">Treino encerrado</h1>
        <p className="text-3xl font-bold">
          {summary.answered} {summary.answered === 1 ? 'respondida' : 'respondidas'}, {summary.correct}{' '}
          {summary.correct === 1 ? 'acerto' : 'acertos'}
        </p>
        <div className="flex flex-col gap-2">
          <Button asChild className="h-12">
            <Link to="/practice">Novo treino</Link>
          </Button>
          <Button asChild variant="outline" className="h-12">
            <Link to="/">Início</Link>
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
  const correct = answered && (question.status === 'voided' || item.response === question.answer)

  const answer = async (displayed: number) => {
    if (answered) return
    const response = item.option_order[displayed]
    try {
      await answerPractice(id, index, response)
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
          <h1 className="text-xl font-bold">Treino</h1>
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
              <AlertTitle>{correct ? 'Correta' : 'Incorreta'}</AlertTitle>
              <AlertDescription>
                {correct ? 'Você acertou esta questão.' : 'A alternativa correta está destacada.'}
              </AlertDescription>
            </Alert>
            <Card>
              <CardContent style={{ fontSize }}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{question.explanation}</ReactMarkdown>
                {question.references.length > 0 && (
                  <>
                    <h2 className="mt-3 font-bold">Referências</h2>
                    <ul className="list-disc pl-5">
                      {question.references.map((ref) => (
                        <li key={ref}>{ref}</li>
                      ))}
                    </ul>
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 gap-2 border-t bg-background p-2">
        <Button variant="outline" className="h-12" onClick={() => void finish()}>
          Encerrar
        </Button>
        <Button
          className="h-12"
          disabled={!answered}
          onClick={() => (index === total - 1 ? void finish() : setIndex(index + 1))}
        >
          Próxima
        </Button>
      </footer>
    </div>
  )
}
