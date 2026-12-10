import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { DiscardAttemptDialog } from '@/components/DiscardAttemptDialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { profiles, topics } from '@/data/bank'
import { getInProgress } from '@/db/attempts'
import { db, type AttemptMode } from '@/db/db'
import type { SubjectId } from '@/engine/types'
import { startPractice } from '@/study/practice'

const ALL_TOPICS = '__all__'
const EMPTY_MESSAGE = 'Nenhuma questão disponível para este filtro.'

export default function PracticeSetup() {
  const navigate = useNavigate()
  const [profileId, setProfileId] = useState<string | null>(null)
  const [subject, setSubject] = useState<SubjectId | null>(null)
  const [topic, setTopic] = useState(ALL_TOPICS)
  const [empty, setEmpty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [discardMode, setDiscardMode] = useState<AttemptMode>()

  useEffect(() => {
    let cancelled = false
    db.settings.get('app').then((settings) => {
      if (!cancelled) setProfileId(settings?.active_profile_id ?? profiles[0].id)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (profileId === null) return null
  const profile = profiles.find((p) => p.id === profileId) ?? profiles[0]
  const subjectTopics = topics.filter((t) => t.subject === subject)

  const chooseSubject = (value: string) => {
    setSubject(value as SubjectId)
    setTopic(ALL_TOPICS)
    setEmpty(false)
  }

  const start = async () => {
    if (!subject) return
    setBusy(true)
    const result = await startPractice(subject, topic === ALL_TOPICS ? null : topic, {
      replaceInProgress: (await getInProgress()) !== undefined,
    })
    if ('empty' in result) {
      setEmpty(true)
      setBusy(false)
      return
    }
    navigate(`/practice/${result.id}`)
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
      <h1 className="text-2xl font-bold">Treino</h1>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Matéria</h2>
        <RadioGroup aria-label="Matéria" value={subject ?? ''} onValueChange={chooseSubject}>
          {profile.components.map((c) => (
            <div key={c.subject} className="flex min-h-12 items-center gap-3">
              <RadioGroupItem value={c.subject} id={`subject-${c.subject}`} />
              <Label htmlFor={`subject-${c.subject}`} className="flex-1 py-3">
                {c.name}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </section>

      {subject && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Tópico</h2>
          <RadioGroup
            aria-label="Tópico"
            value={topic}
            onValueChange={(value) => {
              setTopic(value)
              setEmpty(false)
            }}
          >
            {[{ topic: ALL_TOPICS, name: 'Todos os tópicos' }, ...subjectTopics].map((t) => (
              <div key={t.topic} className="flex min-h-12 items-center gap-3">
                <RadioGroupItem value={t.topic} id={`topic-${t.topic}`} />
                <Label htmlFor={`topic-${t.topic}`} className="flex-1 py-3">
                  {t.name}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </section>
      )}

      {empty && (
        <p role="alert" className="text-destructive">
          {EMPTY_MESSAGE}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Button className="h-12" disabled={!subject || busy} onClick={() => void choose()}>
          Começar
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
      />
    </main>
  )
}
