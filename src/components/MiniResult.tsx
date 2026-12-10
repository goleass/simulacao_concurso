import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import type { Attempt } from '@/db/db'
import type { PercentEntry, PercentScore } from '@/engine/types'
import type { Profile } from '@/schemas/profile'

interface Props {
  attempt: Attempt
  profile: Profile
}

const describe = ({ percent, correct, total }: PercentEntry) =>
  `${percent}% (${correct} de ${total})`

/** Percent correct per subject and overall, from the stored result; no status, no grade. */
export function MiniResult({ attempt, profile }: Props) {
  const navigate = useNavigate()
  const result = attempt.result as PercentScore
  const rows = profile.components.flatMap((c) => {
    const entry = result.subjects[c.subject]
    return entry ? [{ subject: c.subject, name: c.name, entry }] : []
  })

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-3xl font-bold">
        {attempt.mode === 'mistakes' ? 'Resultado de Refazer erros' : 'Resultado do mini-simulado'}
      </h1>
      <Card>
        <CardHeader>
          <CardTitle>Acertos por matéria</CardTitle>
        </CardHeader>
        <CardContent>
          <ul aria-label="Acertos por matéria" className="flex flex-col gap-3">
            {rows.map(({ subject, name, entry }) => (
              <li key={subject} className="flex flex-col gap-1">
                <span>
                  {name}: {describe(entry)}
                </span>
                <Progress value={entry.percent} aria-label={name} />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <p className="text-xl font-medium">Geral: {describe(result.overall)}</p>
      <div className="flex flex-col gap-2">
        <Button className="h-12" onClick={() => navigate(`/result/${attempt.id}/review/0`)}>
          Revisar questões
        </Button>
        <Button asChild variant="outline" className="h-12">
          <Link to="/">Início</Link>
        </Button>
      </div>
    </main>
  )
}
