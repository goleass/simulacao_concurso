import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, type Attempt } from '@/db/db'
import { finishAttempt } from '@/db/finishAttempt'
import { montenegro } from '@/engine/fixtures'
import type { ComponentScore, FullScore, Item } from '@/engine/types'
import Result from './Result'

const MIN = 60_000
const START = 1_800_000_000_000

// Component sizes of the Montenegro profile, in profile order.
const SIZES = [5, 5, 10, 5, 5, 10]

vi.mock('@/data/bank', async (importActual) => {
  const { makeQuestion, montenegro: profile } = await import('@/engine/fixtures')
  return {
    ...(await importActual<typeof import('@/data/bank')>()),
    questions: profile.components.flatMap((c) =>
      Array.from({ length: c.questions }, (_, i) =>
        makeQuestion({ id: `${c.subject}-${i}`, subject: c.subject }),
      ),
    ),
  }
})

const itemsFor = (sizes: number[]): Item[] =>
  montenegro.components.flatMap((c, k) =>
    Array.from({ length: sizes[k] }, (_, i) => ({
      question_id: `${c.subject}-${i}`,
      option_order: [0, 1, 2, 3],
      response: null,
      flagged: false,
    })),
  )

/** Hand-written stored result: `correct` per component, in profile order. */
const scoreOf = (correct: number[], total: number, reasons: string[]): FullScore => ({
  components: montenegro.components.map(
    (c, k): ComponentScore => ({
      subject: c.subject,
      name: c.name,
      correct: correct[k],
      min_correct: c.min_correct,
      points: correct[k] * c.points,
    }),
  ),
  total,
  status: reasons.length === 0 ? 'approved' : 'eliminated',
  reasons,
  missing: [],
})

const attempt = (overrides: Partial<Attempt> = {}): Attempt => ({
  id: 'a',
  profile_id: montenegro.id,
  mode: 'full',
  started_at: START,
  finished_at: START + 65 * MIN,
  remaining_s: 0,
  items: itemsFor(SIZES),
  current_index: 0,
  warnings: [],
  result: null,
  ...overrides,
})

// 5 + 5 + 10 + 4 + 4 + 8 correct: 7.5 + 7.5 + 17.5 + 3 + 3 + 32 = 70.5
const APPROVED = scoreOf([5, 5, 10, 4, 4, 8], 70.5, [])
// 5 + 5 + 2 + 3 + 2 + 4 correct: 7.5 + 7.5 + 3.5 + 2.25 + 1.5 + 16 = 38.25
const ELIMINATED = scoreOf([5, 5, 2, 3, 2, 4], 38.25, [
  'Conhecimentos Específicos: 4 acertos, mínimo 5',
  'Total 38,25, mínimo 40',
])

const show = async (stored: Attempt | null, id = 'a') => {
  if (stored) await db.attempts.add(stored)
  return render(
    <MemoryRouter initialEntries={[`/result/${id}`]}>
      <Routes>
        <Route path="/" element={<p>Tela inicial</p>} />
        <Route path="/result/:id" element={<Result />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('Result', () => {
  it('shows Aprovada as the main status when passing', async () => {
    await show(attempt({ result: APPROVED }))

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Aprovada')
    expect(screen.queryByText('Eliminada')).not.toBeInTheDocument()
    expect(screen.getByText('70,50 de 80,00')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Revisar questões' })).toBeInTheDocument()
  })

  it('shows Eliminada with every reason one per line', async () => {
    await show(attempt({ result: ELIMINATED }))

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Eliminada')
    const reasons = within(screen.getByRole('list', { name: 'Motivos' })).getAllByRole('listitem')
    expect(reasons.map((li) => li.textContent)).toEqual([
      'Conhecimentos Específicos: 4 acertos, mínimo 5',
      'Total 38,25, mínimo 40',
    ])
    expect(screen.getByText('38,25 de 80,00')).toBeInTheDocument()
  })

  it('lists one row per component in profile order', async () => {
    await show(attempt({ result: ELIMINATED }))

    await screen.findByRole('table')
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell').map((c) => c.textContent))).toEqual([
      ['Língua Portuguesa', '5 de 5', '7,50', '1', ''],
      ['Legislação Municipal', '5 de 5', '7,50', '1', ''],
      ['Legislação Específica', '2 de 10', '3,50', '1', ''],
      ['Informática', '3 de 5', '2,25', '1', ''],
      ['Raciocínio Lógico', '2 de 5', '1,50', '1', ''],
      ['Conhecimentos Específicos', '4 de 10', '16,00', '5', 'Abaixo do mínimo'],
    ])
  })

  it('marks rows below the minimum', async () => {
    await show(attempt({ result: ELIMINATED }))

    await screen.findByRole('table')
    const rows = screen.getAllByRole('row').slice(1)
    const marked = rows.filter((row) => within(row).queryByText('Abaixo do mínimo'))
    expect(marked.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
      'Conhecimentos Específicos',
    ])
  })

  it('shows the time spent as hours and minutes', async () => {
    await show(attempt({ result: APPROVED }))

    expect(await screen.findByText('Tempo gasto: 1h 05min')).toBeInTheDocument()
  })

  it('shows the profile duration when the attempt timed out', async () => {
    await show(attempt({ result: APPROVED, finished_at: START + 211 * MIN }))

    expect(await screen.findByText('Tempo gasto: 3h 30min')).toBeInTheDocument()
  })

  it('shows the stored result without recomputing', async () => {
    // every item is blank, so a recomputed score would be 0,00 and Eliminada
    await show(attempt({ result: APPROVED }))

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Aprovada')
    expect(screen.getByText('70,50 de 80,00')).toBeInTheDocument()
  })

  it('redirects to Início when the attempt does not exist', async () => {
    await show(null, 'missing')

    expect(await screen.findByText('Tela inicial')).toBeInTheDocument()
  })

  it('redirects to Início when the attempt is not finished', async () => {
    await show(attempt({ finished_at: null }))

    expect(await screen.findByText('Tela inicial')).toBeInTheDocument()
  })

  it('shows zero grade with every subject below minimum', async () => {
    const reasons = [
      ...montenegro.components.map(
        (c) => `${c.name}: 0 acertos, mínimo ${c.min_correct}`,
      ),
      'Total 0,00, mínimo 40',
    ]
    await show(attempt({ result: scoreOf([0, 0, 0, 0, 0, 0], 0, reasons) }))

    expect(await screen.findByText('0,00 de 80,00')).toBeInTheDocument()
    expect(screen.getAllByText('Abaixo do mínimo')).toHaveLength(6)
    expect(screen.getAllByRole('listitem')).toHaveLength(7)
  })

  it('shows zero grade for an attempt finished with no answers', async () => {
    // not hand-written: the real scoring runs when the unanswered attempt is finished
    await db.attempts.add(attempt({ finished_at: null }))
    await finishAttempt('a', START + MIN)

    await show(null)

    expect(await screen.findByText('0,00 de 80,00')).toBeInTheDocument()
    expect(screen.getAllByText('Abaixo do mínimo')).toHaveLength(6)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Eliminada')
  })

  it('shows only the answered items of an ended mistakes attempt', async () => {
    // 5 items, 2 answered, 1 right (every answer is option 0); finished through the real scoring
    const item = (i: number, response: number | null): Item => ({
      question_id: `portuguese-${i}`,
      option_order: [0, 1, 2, 3],
      response,
      flagged: false,
    })
    await db.attempts.add(
      attempt({
        mode: 'mistakes',
        finished_at: null,
        items: [item(0, 0), item(1, 1), item(2, null), item(3, null), item(4, null)],
      }),
    )
    await finishAttempt('a', START + MIN)

    await show(null)

    expect(await screen.findByText('Geral: 50% (1 de 2)')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Resultado de Refazer erros')
    expect(screen.queryByText(/mini-simulado/)).not.toBeInTheDocument()
  })

  it('shows the real item count of a short subject', async () => {
    // the bank only gave 8 of the 10 Conhecimentos Específicos questions
    await show(
      attempt({
        items: itemsFor([5, 5, 10, 5, 5, 8]),
        result: scoreOf([5, 5, 10, 5, 5, 4], 50, [
          'Conhecimentos Específicos: 4 acertos, mínimo 5',
        ]),
      }),
    )

    await screen.findByRole('table')
    const last = screen.getAllByRole('row').at(-1)!
    expect(within(last).getAllByRole('cell')[1]).toHaveTextContent('4 de 8')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Eliminada')
  })

  it('shows the total with two decimals and a decimal comma', async () => {
    await show(attempt({ result: scoreOf([5, 5, 10, 4, 4, 8], 52.5, []) }))

    expect(await screen.findByText('52,50 de 80,00')).toBeInTheDocument()
  })
})
