import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { Progress } from '@/components/ui/progress'
import { profiles, questions, topics } from '@/data/bank'
import { db, type Attempt } from '@/db/db'
import { formatPoints } from '@/engine/score'
import type { QuestionStats } from '@/engine/types'
import {
  gradeSeries,
  subjectPerformance,
  topicPerformance,
  weakestTopics,
  type Rate,
} from '@/study/performance'

interface Data {
  stats: QuestionStats[]
  attempts: Attempt[]
  profileId: string
}

const chartConfig = { total: { label: 'Pontos', color: 'var(--chart-2)' } } satisfies ChartConfig

const answersText = (n: number) => `${n} ${n === 1 ? 'resposta' : 'respostas'}`
const dayText = (ms: number) => new Date(ms).toLocaleDateString('pt-BR')

function RateText({ rate }: { rate: Rate }) {
  return rate.percent === null ? (
    <span className="whitespace-nowrap text-muted-foreground">sem dados</span>
  ) : (
    <>
      <span className="font-bold">{rate.percent}%</span>
      <span className="text-sm whitespace-nowrap text-muted-foreground">{answersText(rate.answers)}</span>
    </>
  )
}

export default function Performance() {
  const [data, setData] = useState<Data | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([db.settings.get('app'), db.stats.toArray(), db.attempts.toArray()])
      .then(([settings, stats, attempts]): Data => ({
        stats,
        attempts,
        profileId: settings?.active_profile_id ?? '',
      }))
      // storage unavailable: show the screen with no history
      .catch((): Data => ({ stats: [], attempts: [], profileId: '' }))
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!data) return null
  const profile = profiles.find((p) => p.id === data.profileId) ?? profiles[0]
  const subjects = subjectPerformance(profile, questions, data.stats)
  const topicRows = topicPerformance(profile, topics, questions, data.stats)
  const weakest = weakestTopics(topicRows)
  const grades = gradeSeries(data.attempts, profile.id)
  const maxPoints =
    profile.components.reduce((sum, c) => sum + c.questions * Math.round(c.points * 100), 0) / 100
  const known = new Set(questions.map((q) => q.id))
  const empty = !data.stats.some((s) => known.has(s.question_id)) && grades.length === 0

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">Desempenho</h1>

      {empty ? (
        <p>Ainda não há dados. Faça um treino ou simulado.</p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Por matéria</CardTitle>
            </CardHeader>
            <CardContent>
              <ul aria-label="Desempenho por matéria" className="flex flex-col gap-3">
                {subjects.map((s) => (
                  <li key={s.subject} className="flex flex-col gap-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span>{s.name}</span>
                      <RateText rate={s} />
                    </span>
                    <Progress value={s.percent ?? 0} aria-label={s.name} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tópicos mais fracos</CardTitle>
            </CardHeader>
            <CardContent>
              {weakest.length === 0 ? (
                <p>Responda mais questões para ver os tópicos mais fracos.</p>
              ) : (
                <ol aria-label="Tópicos mais fracos" className="flex list-decimal flex-col gap-2 pl-5">
                  {weakest.map((t) => (
                    <li key={`${t.subject}/${t.topic}`}>
                      <span className="flex items-baseline justify-between gap-2">
                        <span>{t.name}</span>
                        <RateText rate={t} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Por tópico</CardTitle>
            </CardHeader>
            <CardContent>
              <ul aria-label="Desempenho por tópico" className="flex flex-col gap-2">
                {topicRows.map((t) => (
                  <li key={`${t.subject}/${t.topic}`} className="flex items-baseline justify-between gap-2">
                    <span>{t.name}</span>
                    <RateText rate={t} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notas dos simulados completos</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {grades.length === 0 ? (
                <p>Nenhum simulado completo finalizado.</p>
              ) : (
                <>
                  <ChartContainer config={chartConfig} className="h-40 w-full">
                    <LineChart
                      accessibilityLayer
                      data={grades.map((g) => ({ day: dayText(g.finished_at), total: g.total }))}
                    >
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="day" tickMargin={8} />
                      <YAxis domain={[0, maxPoints]} width={32} />
                      <Line dataKey="total" stroke="var(--color-total)" strokeWidth={2} />
                    </LineChart>
                  </ChartContainer>
                  <ul aria-label="Notas dos simulados completos" className="flex flex-col gap-1 text-sm">
                    {grades.map((g) => (
                      <li key={g.attempt_id}>
                        {dayText(g.finished_at)}: {formatPoints(g.total, 2)} de {formatPoints(maxPoints)} pontos
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Button asChild variant="outline" className="h-12">
        <Link to="/">Início</Link>
      </Button>
    </main>
  )
}
