import { Flag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { profiles, questions } from '@/data/bank'
import { getAttempt, saveCurrentIndex } from '@/db/attempts'
import type { Attempt } from '@/db/db'
import { cn } from '@/lib/utils'
import { finishAttempt } from '@/services/finishAttempt'
import { finishIfExpired, isExpired } from '@/services/finishIfExpired'

export default function Grid() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [missing, setMissing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    let cancelled = false
    getAttempt(id).then(async (found) => {
      if (cancelled) return
      if (!found) {
        setMissing(true)
        return
      }
      if (await finishIfExpired(found, Date.now())) {
        if (!cancelled) navigate(`/result/${id}`, { replace: true })
        return
      }
      if (!cancelled) setAttempt(found)
    })
    return () => {
      cancelled = true
    }
  }, [id, navigate])

  // The countdown reaching 0 on the grid finishes the attempt; finishAttempt is idempotent.
  useEffect(() => {
    if (!attempt || attempt.mode !== 'full') return
    const timer = setInterval(() => {
      if (!isExpired(attempt, Date.now())) return
      clearInterval(timer)
      void finishAttempt(id, Date.now()).then(() => navigate(`/result/${id}`, { replace: true }))
    }, 1000)
    return () => clearInterval(timer)
  }, [attempt, id, navigate])

  if (missing) return <Navigate to="/" replace />
  if (!attempt) return null
  if (attempt.finished_at !== null) return <Navigate to={`/result/${id}`} replace />
  const profile = profiles.find((p) => p.id === attempt.profile_id)
  if (!profile) return <Navigate to="/" replace />

  const subjectOf = (questionId: string) => questions.find((q) => q.id === questionId)?.subject
  const blanks = attempt.items.filter((item) => item.response === null).length

  const open = async (index: number) => {
    await saveCurrentIndex(id, index)
    navigate(`/attempt/${id}`, { replace: true })
  }
  const finish = async () => {
    await finishAttempt(id, Date.now())
    navigate(`/result/${id}`, { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4 pb-24">
      <h1 className="text-2xl font-bold">Grade de questões</h1>
      {profile.components.map((component) => {
        const entries = attempt.items
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => subjectOf(item.question_id) === component.subject)
        if (entries.length === 0) return null
        return (
          <section key={component.subject}>
            <h2 className="mb-2 font-medium">{component.name}</h2>
            <div role="group" aria-label={component.name} className="flex flex-wrap gap-2">
              {entries.map(({ item, index }) => {
                const answered = item.response !== null
                const state = item.flagged ? 'flagged' : answered ? 'answered' : 'blank'
                return (
                  <Button
                    key={index}
                    variant="outline"
                    data-state={state}
                    aria-label={`Questão ${index + 1}, ${answered ? 'respondida' : 'em branco'}${item.flagged ? ', marcada' : ''}`}
                    className={cn(
                      'relative size-12',
                      answered && 'bg-primary text-primary-foreground hover:bg-primary/80',
                      item.flagged && 'border-2 border-amber-500',
                    )}
                    onClick={() => void open(index)}
                  >
                    {index + 1}
                    {item.flagged && (
                      <Flag aria-hidden className="absolute top-0.5 right-0.5 size-3 text-amber-500" />
                    )}
                  </Button>
                )
              })}
            </div>
          </section>
        )
      })}
      <footer className="fixed inset-x-0 bottom-0 border-t bg-background p-2">
        <Button className="h-12 w-full" onClick={() => setConfirming(true)}>
          Finalizar
        </Button>
      </footer>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finalizar</AlertDialogTitle>
            <AlertDialogDescription>
              {blanks === 0
                ? 'Finalizar o simulado? Todas as questões foram respondidas.'
                : `Finalizar o simulado? Você deixou ${blanks} ${blanks === 1 ? 'questão' : 'questões'} em branco.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void finish()}>Finalizar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
