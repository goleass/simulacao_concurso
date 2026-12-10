import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { MiniResult } from '@/components/MiniResult'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { profiles, questions } from '@/data/bank'
import { getAttempt } from '@/db/attempts'
import type { Attempt } from '@/db/db'
import { formatPoints } from '@/engine'
import type { FullScore } from '@/engine/types'
import { formatGrade, formatTimeSpent } from '@/lib/format'

export default function Result() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let cancelled = false
    getAttempt(id).then((found) => {
      if (cancelled) return
      if (!found || found.finished_at === null || found.result === null) setMissing(true)
      else setAttempt(found)
    })
    return () => {
      cancelled = true
    }
  }, [id])

  if (missing) return <Navigate to="/" replace />
  if (!attempt) return null
  const profile = profiles.find((p) => p.id === attempt.profile_id)
  if (!profile) return <Navigate to="/" replace />

  if (attempt.mode !== 'full') return <MiniResult attempt={attempt} profile={profile} />

  const result = attempt.result as FullScore
  const approved = result.status === 'approved'
  // Sum in cents so the maximum never drifts with float points.
  const maxPoints =
    profile.components.reduce((sum, c) => sum + c.questions * Math.round(c.points * 100), 0) / 100
  const itemCount = (subject: string) =>
    attempt.items.filter((i) => questions.find((q) => q.id === i.question_id)?.subject === subject)
      .length

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Resultado do simulado completo</p>
        <h1 className={approved ? 'text-4xl font-bold text-green-700' : 'text-4xl font-bold text-destructive'}>
          {approved ? 'Aprovada' : 'Eliminada'}
        </h1>
        <p className="text-xl">{formatGrade(result.total, maxPoints)}</p>
        <p className="text-sm text-muted-foreground">
          Tempo gasto: {formatTimeSpent(attempt, profile)}
        </p>
      </header>

      {result.reasons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Motivos da eliminação</CardTitle>
          </CardHeader>
          <CardContent>
            <ul aria-label="Motivos" className="flex flex-col gap-1">
              {result.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Table className="text-[13px]">
        <TableHeader>
          <TableRow>
            <TableHead className="px-1.5">Matéria</TableHead>
            <TableHead className="px-1.5">Acertos</TableHead>
            <TableHead className="px-1.5">Pontos</TableHead>
            <TableHead className="px-1.5">Mínimo</TableHead>
            <TableHead className="px-1.5">Situação</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {result.components.map((c) => (
            <TableRow key={c.subject}>
              <TableCell className="px-1.5 whitespace-normal">{c.name}</TableCell>
              <TableCell className="px-1.5">
                {c.correct} de {itemCount(c.subject)}
              </TableCell>
              <TableCell className="px-1.5">{formatPoints(c.points, 2)}</TableCell>
              <TableCell className="px-1.5">{c.min_correct}</TableCell>
              <TableCell className="px-1.5">
                {c.correct < c.min_correct && <Badge variant="destructive" className="h-auto text-center whitespace-normal">Abaixo do mínimo</Badge>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-2">
        <Button className="h-12" onClick={() => navigate(`/result/${id}/review/0`)}>
          Revisar questões
        </Button>
        <Button asChild variant="outline" className="h-12">
          <Link to="/">Início</Link>
        </Button>
      </div>
    </main>
  )
}
