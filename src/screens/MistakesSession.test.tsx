import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, defaultSettings, type Attempt } from '@/db/db'
import { montenegro } from '@/engine/fixtures'
import MistakesSession from './MistakesSession'

vi.mock('@/data/bank', async (importActual) => {
  const { makeQuestion } = await import('@/engine/fixtures')
  return {
    ...(await importActual<typeof import('@/data/bank')>()),
    questions: [
      ...[0, 1, 2, 3, 4].map((i) =>
        makeQuestion({
          id: `q${i}`,
          stem: `Enunciado ${i}`,
          options: [`Zero ${i}`, `Um ${i}`, `Dois ${i}`, `Três ${i}`],
          answer: 2,
          explanation: `Explicação ${i}`,
        }),
      ),
      makeQuestion({
        id: 'qv',
        stem: 'Enunciado anulada',
        options: ['Zero v', 'Um v', 'Dois v', 'Três v'],
        answer: 2,
        explanation: 'Explicação anulada',
        status: 'voided',
      }),
    ],
  }
})

const attemptOf = (size: number): Attempt => ({
  id: 'm',
  profile_id: montenegro.id,
  mode: 'mistakes',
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
})

const show = async (size: number) => {
  await db.attempts.add(attemptOf(size))
  render(
    <MemoryRouter initialEntries={['/mistakes/m']}>
      <Routes>
        <Route path="/mistakes/:id" element={<MistakesSession />} />
      </Routes>
    </MemoryRouter>,
  )
  await screen.findByTestId('stem')
}

const options = () => within(screen.getByTestId('options')).getAllByRole('button')
/** Taps the displayed option (0 = A). Correct answer is C (index 2). */
const tap = (position: number) => userEvent.click(options()[position])
const next = () => userEvent.click(screen.getByRole('button', { name: 'Próxima' }))

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.put({ ...defaultSettings })
})

describe('MistakesSession', () => {
  it('shows the correction right after answering', async () => {
    await show(3)
    expect(screen.queryByText('Explicação 0')).not.toBeInTheDocument()

    await tap(1)

    expect(await screen.findByText('Explicação 0')).toBeInTheDocument()
    expect(screen.getByText('Incorreta')).toBeInTheDocument()
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, 'wrong', 'correct', null])
    expect((await db.attempts.get('m'))!.items[0].response).toBe(1)
  })

  it('locks the response after correction', async () => {
    await show(3)
    await tap(1)
    await screen.findByText('Explicação 0')

    await userEvent.click(options()[2])
    await userEvent.click(options()[1])

    expect(options().every((b) => b.hasAttribute('disabled'))).toBe(true)
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, 'wrong', 'correct', null])
    expect((await db.attempts.get('m'))!.items[0].response).toBe(1)
  })

  it('marks a voided question as Anulada and counts it as a hit', async () => {
    await db.attempts.add({
      ...attemptOf(1),
      items: [{ question_id: 'qv', option_order: [0, 1, 2, 3], response: null, flagged: false }],
    })
    render(
      <MemoryRouter initialEntries={['/mistakes/m']}>
        <Routes>
          <Route path="/mistakes/:id" element={<MistakesSession />} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByTestId('stem')

    await tap(0)

    expect(await screen.findByText('Anulada — conta como acerto')).toBeInTheDocument()
    expect(screen.getByText('Anulada')).toBeInTheDocument()
    expect(screen.queryByText('Incorreta')).not.toBeInTheDocument()
    expect(screen.queryByText('Correta')).not.toBeInTheDocument()
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, null, null, null])

    await userEvent.click(screen.getByRole('button', { name: 'Ver resumo' }))
    expect(await screen.findByText('1 de 1 acerto')).toBeInTheDocument()
  })

  it('finishes with the answered summary after the last question', async () => {
    await show(3)
    await tap(2)
    await next()
    await tap(1)
    await next()
    await tap(2)
    await userEvent.click(screen.getByRole('button', { name: 'Ver resumo' }))

    expect(await screen.findByText('2 de 3 acertos')).toBeInTheDocument()
    const saved = (await db.attempts.get('m'))!
    expect(saved.finished_at).not.toBeNull()
    expect((await db.stats.toArray()).map((s) => [s.question_id, s.in_mistakes]).sort()).toEqual([
      ['q0', false],
      ['q1', true],
      ['q2', false],
    ])
  })

  it('shows the last correction before the summary', async () => {
    await show(2)
    await tap(2)
    await next()
    expect(screen.getByRole('button', { name: 'Ver resumo' })).toBeDisabled()

    await tap(1)

    expect(await screen.findByText('Explicação 1')).toBeInTheDocument()
    expect(screen.getByText('Incorreta')).toBeInTheDocument()
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, 'wrong', 'correct', null])
    expect(screen.queryByText('Sessão encerrada')).not.toBeInTheDocument()
    expect((await db.attempts.get('m'))!.finished_at).toBeNull()
    expect(screen.getByRole('button', { name: 'Ver resumo' })).toBeEnabled()

    await userEvent.click(screen.getByRole('button', { name: 'Ver resumo' }))

    expect(await screen.findByText('1 de 2 acertos')).toBeInTheDocument()
    expect((await db.attempts.get('m'))!.finished_at).not.toBeNull()
  })

  it('reopens on the last item with its correction when every item was answered', async () => {
    await db.attempts.add({
      ...attemptOf(2),
      items: attemptOf(2).items.map((it) => ({ ...it, response: 2 })),
    })
    render(
      <MemoryRouter initialEntries={['/mistakes/m']}>
        <Routes>
          <Route path="/mistakes/:id" element={<MistakesSession />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Explicação 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver resumo' })).toBeEnabled()
  })

  it('finishes with the answered summary when ending early', async () => {
    await show(5)
    await tap(2)
    await next()
    await tap(0)

    await userEvent.click(screen.getByRole('button', { name: 'Encerrar' }))

    expect(await screen.findByText('1 de 2 acertos')).toBeInTheDocument()
    expect((await db.stats.toArray()).map((s) => s.question_id).sort()).toEqual(['q0', 'q1'])
    expect((await db.attempts.get('m'))!.finished_at).not.toBeNull()
  })

  it('words the summary in singular for one answered item and plural otherwise', async () => {
    const end = () => userEvent.click(screen.getByRole('button', { name: 'Encerrar' }))
    await show(3)
    await tap(1)
    await end()
    expect(await screen.findByText('0 de 1 acerto')).toBeInTheDocument()
    expect(screen.queryByText(/acertos/)).not.toBeInTheDocument()

    cleanup()
    await db.attempts.clear()
    await show(3)
    await tap(2)
    await end()
    expect(await screen.findByText('1 de 1 acerto')).toBeInTheDocument()

    cleanup()
    await db.attempts.clear()
    await show(3)
    await tap(2)
    await next()
    await tap(2)
    await end()
    expect(await screen.findByText('2 de 2 acertos')).toBeInTheDocument()
  })
})
