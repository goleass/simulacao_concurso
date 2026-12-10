import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, type Attempt } from '@/db/db'
import { makeQuestion, makeStats } from '@/engine/fixtures'
import type { FullScore } from '@/engine/types'
import Performance from './Performance'

vi.mock('@/data/bank', () => {
  const q = (id: string, subject: 'portuguese' | 'computing' | 'general_knowledge' | 'other_municipal_law', topic: string) =>
    makeQuestion({ id, subject, topic })
  return {
    questions: [
      q('p1', 'portuguese', 'syntax'),
      q('p2', 'portuguese', 'syntax'),
      q('p3', 'portuguese', 'punctuation'),
      q('c1', 'computing', 'email'),
      q('g1', 'general_knowledge', 'current_affairs'),
      q('o1', 'other_municipal_law', 'codes_other'),
    ],
    passages: [],
    topics: [
      { subject: 'portuguese', topic: 'syntax', name: 'Sintaxe' },
      { subject: 'portuguese', topic: 'punctuation', name: 'Pontuação' },
      { subject: 'computing', topic: 'email', name: 'E-mail' },
      { subject: 'general_knowledge', topic: 'current_affairs', name: 'Atualidades' },
      { subject: 'other_municipal_law', topic: 'codes_other', name: 'Códigos e posturas de outros municípios' },
    ],
    profiles: [
      {
        id: 'p',
        name: 'Perfil',
        board: 'B',
        duration_min: 60,
        min_total_points: 1,
        components: [
          { subject: 'portuguese', name: 'Língua Portuguesa', questions: 5, points: 1.5, min_correct: 1 },
          { subject: 'computing', name: 'Informática', questions: 5, points: 0.75, min_correct: 1 },
        ],
      },
    ],
  }
})

// recharts' ResponsiveContainer needs ResizeObserver, which jsdom lacks
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

const full = (total: number): FullScore => ({
  components: [],
  total,
  status: 'approved',
  reasons: [],
  missing: [],
})
const finishedFull = (id: string, finished_at: number, total: number): Attempt => ({
  id,
  profile_id: 'p',
  mode: 'full',
  started_at: 0,
  finished_at,
  remaining_s: 0,
  items: [],
  current_index: 0,
  warnings: [],
  result: full(total),
})

const open = () =>
  render(
    <MemoryRouter>
      <Performance />
    </MemoryRouter>,
  )

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.update('app', { active_profile_id: 'p' })
})

describe('Performance', () => {
  it('POL-37 shows the empty message when storage is unavailable', async () => {
    vi.spyOn(db.settings, 'get').mockRejectedValue(new Error('IndexedDB is unavailable'))
    open()
    expect(await screen.findByText('Ainda não há dados. Faça um treino ou simulado.')).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('STD-35 empty performance message', async () => {
    open()
    expect(await screen.findByText('Ainda não há dados. Faça um treino ou simulado.')).toBeInTheDocument()
    expect(screen.queryByText('Nenhum simulado completo finalizado.')).not.toBeInTheDocument()
    expect(screen.queryByText('Língua Portuguesa')).not.toBeInTheDocument()
  })

  it('STD-41 stats of removed questions alone show the empty message', async () => {
    await db.stats.bulkAdd([makeStats('gone', { correct: 2, wrong: 1 })])
    open()
    expect(await screen.findByText('Ainda não há dados. Faça um treino ou simulado.')).toBeInTheDocument()
    expect(screen.queryByText('sem dados')).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Desempenho por matéria' })).not.toBeInTheDocument()
  })

  it('STD-41 stats of removed questions do not hide the screen when a full attempt is finished', async () => {
    await db.stats.bulkAdd([makeStats('gone', { correct: 2, wrong: 1 })])
    await db.attempts.add(finishedFull('f1', new Date(2026, 11, 5, 12).getTime(), 42))
    open()
    expect(await screen.findByRole('list', { name: 'Desempenho por matéria' })).toBeInTheDocument()
    expect(screen.queryByText('Ainda não há dados. Faça um treino ou simulado.')).not.toBeInTheDocument()
  })

  it('AD-006 answers on general_knowledge and other_municipal_law do not appear in the subject or topic lists', async () => {
    await db.stats.bulkAdd([
      makeStats('p1', { correct: 1, wrong: 0 }),
      makeStats('g1', { correct: 0, wrong: 5 }),
      makeStats('o1', { correct: 0, wrong: 5 }),
    ])
    open()
    const subjects = await screen.findByRole('list', { name: 'Desempenho por matéria' })
    expect(within(subjects).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Língua Portuguesa100%1 resposta',
      'Informáticasem dados',
    ])
    const topicsList = screen.getByRole('list', { name: 'Desempenho por tópico' })
    expect(within(topicsList).queryByText('Atualidades')).not.toBeInTheDocument()
    expect(screen.queryByText('Conhecimentos Gerais')).not.toBeInTheDocument()
    expect(screen.queryByText('Legislação de Outros Municípios')).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Tópicos mais fracos' })).not.toBeInTheDocument()
  })

  it('STD-36 weakest list hidden below three answers', async () => {
    await db.stats.bulkAdd([makeStats('p1', { correct: 1, wrong: 1 })])
    open()
    expect(
      await screen.findByText('Responda mais questões para ver os tópicos mais fracos.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Tópicos mais fracos' })).not.toBeInTheDocument()
    expect(screen.queryByText('Ainda não há dados. Faça um treino ou simulado.')).not.toBeInTheDocument()
  })

  it('STD-37 grades line replaced without full attempts', async () => {
    await db.stats.bulkAdd([makeStats('p1', { correct: 1, wrong: 1 })])
    open()
    expect(await screen.findByText('Nenhum simulado completo finalizado.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Notas dos simulados completos' })).not.toBeInTheDocument()
  })

  it('STD-35 a finished full attempt alone shows the screen instead of the empty message', async () => {
    await db.attempts.add(finishedFull('f1', new Date(2026, 11, 5, 12).getTime(), 42))
    open()
    const grades = await screen.findByRole('list', { name: 'Notas dos simulados completos' })
    expect(within(grades).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '05/12/2026: 42,00 de 11,25 pontos',
    ])
    expect(screen.queryByText('Ainda não há dados. Faça um treino ou simulado.')).not.toBeInTheDocument()
  })

  it('STD-30 shows each subject with percent and sem dados', async () => {
    await db.stats.bulkAdd([
      makeStats('p1', { correct: 1, wrong: 1 }),
      makeStats('p2', { correct: 1, wrong: 0 }),
    ])
    open()
    const list = await screen.findByRole('list', { name: 'Desempenho por matéria' })
    const rows = within(list).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      'Língua Portuguesa67%3 respostas',
      'Informáticasem dados',
    ])
  })

  it('STD-34 subject and topic without answers show sem dados and not 0%', async () => {
    await db.stats.bulkAdd([makeStats('p1', { correct: 1, wrong: 1 })])
    open()
    const subjects = await screen.findByRole('list', { name: 'Desempenho por matéria' })
    const informatica = within(subjects).getByText('Informática').closest('li')!
    expect(informatica).toHaveTextContent('sem dados')
    expect(informatica).not.toHaveTextContent('0%')

    const topics = screen.getByRole('list', { name: 'Desempenho por tópico' })
    for (const name of ['Pontuação', 'E-mail']) {
      const row = within(topics).getByText(name).closest('li')!
      expect(row).toHaveTextContent('sem dados')
      expect(row).not.toHaveTextContent('0%')
    }
  })

  it('STD-31 shows each topic with percent and answer count', async () => {
    await db.stats.bulkAdd([
      makeStats('p1', { correct: 3, wrong: 1 }),
      makeStats('p3', { correct: 0, wrong: 1 }),
    ])
    open()
    const list = await screen.findByRole('list', { name: 'Desempenho por tópico' })
    expect(within(list).getAllByRole('listitem').map((r) => r.textContent)).toEqual([
      'Sintaxe75%4 respostas',
      'Pontuação0%1 resposta',
      'E-mailsem dados',
    ])
  })

  it('STD-32 lists the weakest topics from lowest percent', async () => {
    await db.stats.bulkAdd([
      makeStats('p1', { correct: 3, wrong: 1 }),
      makeStats('p3', { correct: 1, wrong: 2 }),
      makeStats('c1', { correct: 0, wrong: 1 }),
    ])
    open()
    const list = await screen.findByRole('list', { name: 'Tópicos mais fracos' })
    expect(within(list).getAllByRole('listitem').map((r) => r.textContent)).toEqual([
      'Pontuação33%3 respostas',
      'Sintaxe75%4 respostas',
    ])
    expect(
      screen.queryByText('Responda mais questões para ver os tópicos mais fracos.'),
    ).not.toBeInTheDocument()
  })

  it('STD-33 lists full-exam grades in finished order', async () => {
    await db.attempts.bulkAdd([
      finishedFull('late', new Date(2026, 11, 8, 12).getTime(), 5.5),
      finishedFull('early', new Date(2026, 11, 2, 12).getTime(), 3),
    ])
    open()
    const list = await screen.findByRole('list', { name: 'Notas dos simulados completos' })
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '02/12/2026: 3,00 de 11,25 pontos',
      '08/12/2026: 5,50 de 11,25 pontos',
    ])
    expect(screen.queryByText('Nenhum simulado completo finalizado.')).not.toBeInTheDocument()
  })
})
