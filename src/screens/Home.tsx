import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { DiscardAttemptDialog } from '@/components/DiscardAttemptDialog'
import { StorageWarning } from '@/components/StorageWarning'
import { MiniSizeDialog } from '@/components/MiniSizeDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { profiles, questions } from '@/data/bank'
import { db, type Attempt } from '@/db/db'
import { formatCountdown, remainingSeconds } from '@/lib/countdown'
import { lastGrade, weakestSubject, type LastGrade } from '@/services/homeSummary'
import { finishIfExpired } from '@/services/finishIfExpired'
import { startAttempt } from '@/services/startAttempt'

interface HomeData {
  profileName: string
  inProgress: Attempt | null
  /** Seconds left of the in-progress `full` attempt, read when Home loaded. */
  remaining: number | null
  grade: LastGrade | null
  weakest: string | null
  /** Set when the in-progress full attempt ran out of time and was just finished. */
  expiredId: string | null
}

const MODE_LABEL = {
  full: 'Simulado completo',
  mini: 'Mini-simulado',
  mistakes: 'Refazer erros',
  practice: 'Treino',
} as const

/** The screen that resumes an in-progress attempt. */
const resumePath = (attempt: Attempt) =>
  attempt.mode === 'mistakes'
    ? `/mistakes/${attempt.id}`
    : attempt.mode === 'practice'
      ? `/practice/${attempt.id}`
      : `/attempt/${attempt.id}`

const resumeLabel = (attempt: Attempt) =>
  attempt.mode === 'practice' ? 'Continuar treino' : 'Continuar simulado'

const START_FAILED_ERROR = 'Não foi possível iniciar o simulado. Tente novamente.'

const loadHome = async (): Promise<HomeData> => {
  const [settings, attempts] = await Promise.all([db.settings.get('app'), db.attempts.toArray()])
  const profile = profiles.find((p) => p.id === settings?.active_profile_id) ?? profiles[0]
  const inProgress = attempts.find((a) => a.finished_at === null) ?? null
  if (inProgress && (await finishIfExpired(inProgress, Date.now()))) {
    return {
      profileName: profile.name,
      inProgress: null,
      remaining: null,
      grade: null,
      weakest: null,
      expiredId: inProgress.id,
    }
  }
  return {
    profileName: profile.name,
    inProgress,
    remaining:
      inProgress?.mode === 'full'
        ? remainingSeconds(inProgress.started_at, profile.duration_min, Date.now())
        : null,
    grade: lastGrade(attempts, profile),
    weakest: weakestSubject(attempts, profile, questions),
    expiredId: null,
  }
}

const emptyHome = (): HomeData => ({
  profileName: profiles[0].name,
  inProgress: null,
  remaining: null,
  grade: null,
  weakest: null,
  expiredId: null,
})

export default function Home() {
  const navigate = useNavigate()
  const [data, setData] = useState<HomeData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [pendingMode, setPendingMode] = useState<'full' | 'mini'>('full')
  const [sizeOpen, setSizeOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadHome()
      // storage unavailable: show Home with no history (StorageWarning explains why)
      .catch((): HomeData => emptyHome())
      .then((loaded) => {
        if (cancelled) return
        if (loaded.expiredId) navigate(`/result/${loaded.expiredId}`, { replace: true })
        else setData(loaded)
      })
    return () => {
      cancelled = true
    }
  }, [navigate])

  if (!data) return null
  const { inProgress } = data

  const start = async (mode: 'full' | 'mini', size?: 10 | 20) => {
    setBusy(true)
    setError(null)
    try {
      const result = await startAttempt(mode, size, { replaceInProgress: inProgress !== null })
      if ('error' in result) {
        setError(result.error)
        setData(await loadHome())
        setBusy(false)
        return
      }
      navigate(`/attempt/${result.id}`)
    } catch {
      // storage unavailable: keep Home and its buttons usable
      setError(START_FAILED_ERROR)
      setBusy(false)
    }
  }

  const choose = (mode: 'full' | 'mini') => {
    setPendingMode(mode)
    if (inProgress) setDiscardOpen(true)
    else if (mode === 'mini') setSizeOpen(true)
    else void start('full')
  }

  const confirmDiscard = () => {
    if (pendingMode === 'mini') setSizeOpen(true)
    else void start('full')
  }

  const pickSize = (size: 10 | 20) => {
    setSizeOpen(false)
    void start('mini', size)
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <header>
        <h1 className="text-2xl font-bold">Simulados Nutri</h1>
        <h2 className="text-lg">{data.profileName}</h2>
        <p className="text-sm text-muted-foreground">{questions.length} questões carregadas</p>
      </header>

      <StorageWarning />

      {inProgress && (
        <Card aria-label={resumeLabel(inProgress)} role="region">
          <CardHeader>
            <CardTitle>{MODE_LABEL[inProgress.mode as keyof typeof MODE_LABEL]}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p>
              {inProgress.items.filter((i) => i.response !== null).length} de{' '}
              {inProgress.items.length} respondidas
            </p>
            {data.remaining !== null && <p>Tempo restante: {formatCountdown(data.remaining)}</p>}
            <Button asChild className="h-12">
              <Link to={resumePath(inProgress)}>{resumeLabel(inProgress)}</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <section className="flex flex-col gap-3 rounded-lg border p-3">
        <div>
          <p className="text-sm text-muted-foreground">Última nota</p>
          <p>
            {data.grade
              ? `${data.grade.text} (${data.grade.status})`
              : 'Nenhum simulado completo ainda'}
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Matéria mais fraca</p>
          <p>{data.weakest ?? 'Sem dados ainda'}</p>
        </div>
      </section>

      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Button className="h-12" disabled={busy} onClick={() => choose('full')}>
          Simulado completo
        </Button>
        <Button className="h-12" disabled={busy} onClick={() => choose('mini')}>
          Mini-simulado
        </Button>
        <Button variant="secondary" className="h-12" onClick={() => navigate('/practice')}>
          Treino
        </Button>
        <Button variant="secondary" className="h-12" onClick={() => navigate('/mistakes')}>
          Refazer erros
        </Button>
      </div>

      <nav className="flex flex-col">
        <Link to="/performance" className="flex min-h-12 items-center underline">
          Desempenho
        </Link>
        <Link to="/review" className="flex min-h-12 items-center underline">
          Revisão de rascunhos
        </Link>
        <Link to="/settings" className="flex min-h-12 items-center underline">
          Configurações
        </Link>
      </nav>

      <DiscardAttemptDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onConfirm={confirmDiscard}
        inProgressMode={inProgress?.mode}
      />
      <MiniSizeDialog open={sizeOpen} onOpenChange={setSizeOpen} onPick={pickSize} />
    </main>
  )
}
