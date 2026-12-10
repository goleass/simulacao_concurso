import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, defaultSettings, type Attempt } from '@/db/db'
import { montenegro } from '@/engine/fixtures'
import PracticeSession from './PracticeSession'

vi.mock('@/data/bank', async (importActual) => {
  const { makeQuestion } = await import('@/engine/fixtures')
  return {
    ...(await importActual<typeof import('@/data/bank')>()),
    questions: [0, 1, 2].map((i) =>
      makeQuestion({
        id: `q${i}`,
        stem: `Enunciado ${i}`,
        options: [`Zero ${i}`, `Um ${i}`, `Dois ${i}`, `Três ${i}`],
        answer: 2,
        explanation: `Explicação ${i}`,
        references: [`Lei ${i}`],
      }),
    ),
  }
})

const attemptOf = (size: number, overrides: Partial<Attempt> = {}): Attempt => ({
  id: 'p',
  profile_id: montenegro.id,
  mode: 'practice',
  started_at: 1,
  finished_at: null,
  remaining_s: 0,
  items: Array.from({ length: size }, (_, i) => ({
    question_id: `q${i}`,
    option_order: [0, 1, 2, 3],
    response: null,
    flagged: false,
  })),
  current_index: 0,
  warnings: [],
  result: null,
  ...overrides,
})

const show = async (attempt: Attempt) => {
  await db.attempts.add(attempt)
  render(
    <MemoryRouter initialEntries={['/practice/p']}>
      <Routes>
        <Route path="/practice/:id" element={<PracticeSession />} />
        <Route path="/practice" element={<p>Configurar treino</p>} />
        <Route path="/" element={<p>Início</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const options = () => within(screen.getByTestId('options')).getAllByRole('button')
/** Taps the displayed option (0 = A). The correct answer is C (index 2). */
const tap = (position: number) => userEvent.click(options()[position])
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.put({ ...defaultSettings })
})

describe('PracticeSession', () => {
  it('STD-06 a wrong answer locks options, marks both and shows explanation and references', async () => {
    await show(attemptOf(3))
    await screen.findByTestId('stem')
    expect(screen.queryByText('Explicação 0')).not.toBeInTheDocument()

    await tap(1)

    expect(await screen.findByText('Explicação 0')).toBeInTheDocument()
    expect(screen.getByText('Incorreta')).toBeInTheDocument()
    expect(screen.getByText('Lei 0')).toBeInTheDocument()
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, 'wrong', 'correct', null])
    expect(options().every((b) => b.hasAttribute('disabled'))).toBe(true)

    await tap(2)
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, 'wrong', 'correct', null])
    expect((await db.attempts.get('p'))!.items[0].response).toBe(1)
  })

  it('STD-06 a correct answer is marked Correta', async () => {
    await show(attemptOf(3))
    await screen.findByTestId('stem')

    await tap(2)

    expect(await screen.findByText('Correta')).toBeInTheDocument()
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, null, 'correct', null])
  })

  it('STD-07 next stays disabled until the answer is saved to stats', async () => {
    await show(attemptOf(3))
    await screen.findByTestId('stem')
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled()

    await tap(1)

    await screen.findByText('Explicação 0')
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeEnabled()
    expect(await db.stats.get('q0')).toMatchObject({ seen: 1, correct: 0, wrong: 1 })
  })

  it('STD-08 encerrar shows answered and correct summary without grade', async () => {
    await show(attemptOf(3))
    await screen.findByTestId('stem')
    await tap(1)
    await screen.findByText('Explicação 0')

    await press('Encerrar')

    expect(await screen.findByText('1 respondida, 0 acertos')).toBeInTheDocument()
    expect(screen.queryByText(/nota|pontos/i)).not.toBeInTheDocument()
    expect((await db.stats.toArray()).map((s) => s.question_id)).toEqual(['q0'])
    expect((await db.attempts.get('p'))!.finished_at).not.toBeNull()
  })

  it('STD-08 encerrar with nothing answered shows zero and zero', async () => {
    await show(attemptOf(3))
    await screen.findByTestId('stem')

    await press('Encerrar')

    expect(await screen.findByText('0 respondidas, 0 acertos')).toBeInTheDocument()
    expect(await db.stats.count()).toBe(0)
  })

  it('STD-08 summary uses plural and singular forms', async () => {
    await show(attemptOf(3))
    await screen.findByTestId('stem')
    await tap(2)
    await press('Próxima')
    await screen.findByText('Enunciado 1')
    await tap(0)
    await screen.findByText('Explicação 1')

    await press('Encerrar')

    expect(await screen.findByText('2 respondidas, 1 acerto')).toBeInTheDocument()
  })

  it('STD-09 next on last question shows summary', async () => {
    await show(attemptOf(2))
    await screen.findByTestId('stem')
    await tap(2)
    await press('Próxima')
    await screen.findByText('Enunciado 1')
    await tap(2)
    await screen.findByText('Explicação 1')

    await press('Próxima')

    expect(await screen.findByText('2 respondidas, 2 acertos')).toBeInTheDocument()
    expect((await db.attempts.get('p'))!.finished_at).not.toBeNull()
  })

  it('STD-12 reopening resumes on the first unanswered question', async () => {
    const attempt = attemptOf(3)
    attempt.items[0].response = 1
    await show(attempt)

    expect(await screen.findByText('Enunciado 1')).toBeInTheDocument()
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('STD-12 reopening a finished session shows its summary', async () => {
    const attempt = attemptOf(3, {
      finished_at: 5,
      result: { subjects: {}, overall: { correct: 1, total: 1, percent: 100 } },
    })
    attempt.items[0].response = 2
    await show(attempt)

    expect(await screen.findByText('1 respondida, 1 acerto')).toBeInTheDocument()
  })
})
