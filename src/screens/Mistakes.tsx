import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { DiscardAttemptDialog } from '@/components/DiscardAttemptDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { profiles, questions } from '@/data/bank'
import { getInProgress } from '@/db/attempts'
import { getAssemblyOptions } from '@/db/assemblyOptions'
import { db, type AttemptMode } from '@/db/db'
import { getNotebook, type Notebook } from '@/db/mistakes'
import { startAttempt } from '@/services/startAttempt'

export default function Mistakes() {
  const navigate = useNavigate()
  const [notebook, setNotebook] = useState<Notebook | null>(null)
  const [profileId, setProfileId] = useState<string>(profiles[0].id)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [discardMode, setDiscardMode] = useState<AttemptMode>()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const settings = await db.settings.get('app')
      const loaded = await getNotebook(questions, await getAssemblyOptions())
      if (cancelled) return
      setProfileId(settings?.active_profile_id ?? profiles[0].id)
      setNotebook(loaded)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (!notebook) return null
  const profile = profiles.find((p) => p.id === profileId) ?? profiles[0]

  const start = async () => {
    setBusy(true)
    setError(null)
    const result = await startAttempt('mistakes', undefined, {
      replaceInProgress: (await getInProgress()) !== undefined,
    })
    if ('error' in result) {
      setError(result.error)
      setBusy(false)
      return
    }
    navigate(`/mistakes/${result.id}`)
  }

  const choose = async () => {
    const inProgress = await getInProgress()
    if (inProgress) {
      setDiscardMode(inProgress.mode)
      setDiscardOpen(true)
    } else await start()
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">Caderno de erros</h1>
      {notebook.count === 0 ? (
        <p>Nenhuma questão no caderno de erros.</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              {notebook.count} {notebook.count === 1 ? 'questão' : 'questões'} no caderno de erros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul aria-label="Por matéria" className="flex flex-col gap-1">
              {profile.components.flatMap((c) => {
                const count = notebook.bySubject[c.subject]
                return count ? [<li key={c.subject}>{c.name}: {count}</li>] : []
              })}
            </ul>
          </CardContent>
        </Card>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Button className="h-12" disabled={notebook.count === 0 || busy} onClick={() => void choose()}>
          Refazer erros
        </Button>
        <Button asChild variant="outline" className="h-12">
          <Link to="/">Início</Link>
        </Button>
      </div>
      <DiscardAttemptDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onConfirm={() => void start()}
        inProgressMode={discardMode}
        title={`Descartar o ${discardMode === 'practice' ? 'treino' : 'simulado'} em andamento?`}
      />
    </main>
  )
}
