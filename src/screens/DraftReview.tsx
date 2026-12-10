import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link } from 'react-router'
import { QuestionBody } from '@/components/QuestionBody'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { passages, profiles, questions, topics } from '@/data/bank'
import type { Review } from '@/db/db'
import { buildExport, listReviews, saveReview } from '@/db/reviews'
import { sourceLine } from '@/lib/sourceLine'
import { extraSubjectNames } from '@/lib/subjectNames'
import type { SubjectId } from '@/engine/types'
import { pendingDrafts, reviewCounts } from '@/study/drafts'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const subjectName = (subject: SubjectId) =>
  profiles.flatMap((p) => p.components).find((c) => c.subject === subject)?.name ??
  extraSubjectNames[subject] ??
  subject

const download = ({ filename, body }: Awaited<ReturnType<typeof buildExport>>) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export default function DraftReview() {
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [problemOpen, setProblemOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  // Drafts decided in this session are not shown again, even if the selector makes them pending.
  const [decided, setDecided] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    let cancelled = false
    listReviews().then((rows) => {
      if (!cancelled) setReviews(rows)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!reviews) return null
  const draft = pendingDrafts(questions, reviews).find((q) => !decided.has(q.id))
  const counts = reviewCounts(questions, reviews)

  const decide = async (decision: Review['decision'], text: string) => {
    try {
      await saveReview(draft.id, decision, text)
      setDecided((ids) => new Set(ids).add(draft.id))
      setReviews(await listReviews())
      setError(null)
      setProblemOpen(false)
      setComment('')
    } catch {
      setError('Não foi possível salvar a decisão. Tente de novo.')
    }
  }

  const exportDecisions = async () => download(await buildExport())

  const passage = draft && passages.find((p) => p.id === draft.passage_id)
  const topicName = draft && (topics.find((t) => t.subject === draft.subject && t.topic === draft.topic)?.name ?? draft.topic)

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4 pb-28">
      <h1 className="text-2xl font-bold">Revisão de rascunhos</h1>
      <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
        <span>{plural(counts.pending, 'rascunho pendente', 'rascunhos pendentes')}</span>
        <span>{plural(counts.decided, 'decisão salva', 'decisões salvas')}</span>
      </p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}

      {draft ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge>{subjectName(draft.subject)}</Badge>
            <Badge variant="secondary">{topicName}</Badge>
          </div>
          {passage && (
            <Card>
              <CardContent>
                <h2 className="font-bold">{passage.title}</h2>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{passage.content}</ReactMarkdown>
              </CardContent>
            </Card>
          )}
          <QuestionBody
            key={draft.id}
            question={draft}
            item={{
              question_id: draft.id,
              option_order: draft.options.map((_, i) => i),
              response: null,
              flagged: false,
            }}
            fontSize={16}
            review
          />
          <Card>
            <CardContent>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft.explanation}</ReactMarkdown>
              {draft.references.length > 0 && (
                <>
                  <h2 className="mt-3 font-bold">Referências</h2>
                  <ul className="list-disc pl-5">
                    {draft.references.map((ref) => (
                      <li key={ref}>{ref}</li>
                    ))}
                  </ul>
                </>
              )}
              <p className="mt-3 text-sm text-muted-foreground">{sourceLine(draft)}</p>
            </CardContent>
          </Card>
          <div className="grid grid-cols-2 gap-2">
            <Button className="h-12" onClick={() => void decide('approve', '')}>
              Aprovar
            </Button>
            <Button variant="outline" className="h-12" onClick={() => setProblemOpen(true)}>
              Tem problema
            </Button>
          </div>
        </>
      ) : (
        <p>Nenhum rascunho para revisar.</p>
      )}

      <div className="flex flex-col gap-2">
        <Button
          variant="secondary"
          className="h-12"
          disabled={reviews.length === 0}
          onClick={() => void exportDecisions()}
        >
          Exportar decisões
        </Button>
        <Button asChild variant="outline" className="h-12">
          <Link to="/">Início</Link>
        </Button>
      </div>

      <Dialog
        open={problemOpen}
        onOpenChange={(open) => {
          setProblemOpen(open)
          if (!open) setComment('')
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Qual é o problema?</DialogTitle>
            <DialogDescription>Descreva o que está errado nesta questão.</DialogDescription>
          </DialogHeader>
          <Label htmlFor="problem-comment">Comentário</Label>
          <Textarea
            id="problem-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setProblemOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={comment.trim() === ''} onClick={() => void decide('problem', comment)}>
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
