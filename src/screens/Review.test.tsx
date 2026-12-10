import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, defaultSettings, type Attempt } from '@/db/db'
import { montenegro } from '@/engine/fixtures'
import Review from './Review'

vi.mock('@/data/bank', async (importActual) => {
  const { makeQuestion } = await import('@/engine/fixtures')
  const opts = (id: string) => [0, 1, 2, 3].map((k) => `Opção ${k} de ${id}`)
  return {
    ...(await importActual<typeof import('@/data/bank')>()),
    passages: [{ id: 'p1', title: 'Título do texto', content: 'Conteúdo do texto de apoio.', source: 'x' }],
    questions: [
      makeQuestion({
        id: 'q-ok',
        stem: 'Enunciado da primeira',
        passage_id: 'p1',
        image: '/img.png',
        options: opts('q-ok'),
        answer: 0,
        explanation: 'Explicação da **primeira**',
        references: ['Referência um', 'Referência dois'],
        source: { type: 'official', board: 'FUNDATEC', agency: 'Pref. Estrela Velha/RS', year: 2026, number: 36 },
        status: 'official',
      }),
      makeQuestion({ id: 'q-wrong', stem: 'Enunciado da segunda', options: opts('q-wrong'), answer: 2, explanation: 'Explicação da segunda' }),
      makeQuestion({ id: 'q-void', stem: 'Enunciado da anulada', options: opts('q-void'), answer: 2, explanation: 'Explicação da anulada', status: 'voided' }),
      makeQuestion({ id: 'q-blank', stem: 'Enunciado da terceira', options: opts('q-blank'), answer: 3, explanation: 'Explicação da terceira', source: { type: 'variation', of: 'x' } }),
    ],
  }
})

const attempt: Attempt = {
  id: 'a',
  profile_id: montenegro.id,
  mode: 'full',
  started_at: 1,
  finished_at: 2,
  remaining_s: 0,
  items: [
    // shown C, A, B, D; correct original 0 is shown second; she chose it
    { question_id: 'q-ok', option_order: [2, 0, 1, 3], response: 0, flagged: false },
    // shown B, A, D, C; correct original 2 is shown D; she chose original 0 (shown B)
    { question_id: 'q-wrong', option_order: [1, 0, 3, 2], response: 0, flagged: false },
    { question_id: 'q-blank', option_order: [0, 1, 2, 3], response: null, flagged: false },
  ],
  current_index: 0,
  warnings: [],
  result: null,
}

const show = (index = 0) =>
  render(
    <MemoryRouter initialEntries={[`/result/a/review/${index}`]}>
      <Routes>
        <Route path="/result/:id" element={<p>Tela de resultado a</p>} />
        <Route path="/result/:id/review/:index" element={<Review />} />
      </Routes>
    </MemoryRouter>,
  )

const options = () => within(screen.getByTestId('options')).getAllByRole('button')

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.put({ ...defaultSettings })
  await db.attempts.add(attempt)
})

describe('Review', () => {
  it('POL-39 shows a message and a way back when every question is absent from the bank', async () => {
    await db.attempts.put({
      ...attempt,
      id: 'ghost',
      items: [{ question_id: 'ghost-q', option_order: [0, 1, 2, 3], response: 0, flagged: false }],
    })
    render(
      <MemoryRouter initialEntries={['/result/ghost/review/0']}>
        <Routes>
          <Route path="/result/:id" element={<p>Tela de resultado ghost</p>} />
          <Route path="/result/:id/review/:index" element={<Review />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByText('As questões deste simulado não estão mais no banco de questões.'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Voltar ao resultado' }))
    expect(screen.getByText('Tela de resultado ghost')).toBeVisible()
  })

  it('shows stem passage image and options in stored order', async () => {
    show(0)

    expect(await screen.findByTestId('stem')).toHaveTextContent('Enunciado da primeira')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar texto' }))
    expect(screen.getByText('Conteúdo do texto de apoio.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Imagem da questão' })).toHaveAttribute('src', '/img.png')
    expect(options().map((b) => b.textContent)).toEqual([
      'AOpção 2 de q-ok',
      'BOpção 0 de q-okCorreta (sua resposta)',
      'COpção 1 de q-ok',
      'DOpção 3 de q-ok',
    ])
  })

  it('highlights the correct option', async () => {
    show(1)

    await screen.findByTestId('stem')
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, 'wrong', null, 'correct'])
    expect(options()[3]).toHaveTextContent('DOpção 2 de q-wrongCorreta')
  })

  it('marks the chosen wrong option', async () => {
    show(1)

    await screen.findByTestId('stem')
    expect(options()[1]).toHaveAttribute('data-status', 'wrong')
    expect(options()[1]).toHaveTextContent('BOpção 0 de q-wrongErrada (sua resposta)')
    expect(screen.getByText('Sua resposta: B')).toBeInTheDocument()
  })

  it('shows Em branco for a blank item', async () => {
    show(2)

    await screen.findByTestId('stem')
    expect(screen.getByText('Sua resposta: Em branco')).toBeInTheDocument()
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, null, null, 'correct'])
  })

  it('shows explanation and references', async () => {
    show(0)

    await screen.findByTestId('stem')
    expect(screen.getByText('primeira').tagName).toBe('STRONG')
    expect(screen.getByText('Referência um')).toBeInTheDocument()
    expect(screen.getByText('Referência dois')).toBeInTheDocument()
  })

  it('shows the official source line', async () => {
    show(0)

    expect(
      await screen.findByText('FUNDATEC · Pref. Estrela Velha/RS · 2026 · questão 36'),
    ).toBeInTheDocument()
  })

  it('shows the variation and generated source lines', async () => {
    show(2)
    expect(await screen.findByText('Variação de questão oficial')).toBeInTheDocument()
    cleanup()
    show(1)
    expect(await screen.findByText('Questão inédita (gerada por IA)')).toBeInTheDocument()
  })

  it('navigates in attempt order', async () => {
    show(0)
    const stem = async (text: string) =>
      expect(await screen.findByTestId('stem')).toHaveTextContent(text)

    await stem('Enunciado da primeira')
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Próxima' }))
    await stem('Enunciado da segunda')
    await userEvent.click(screen.getByRole('button', { name: 'Próxima' }))
    await stem('Enunciado da terceira')
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await stem('Enunciado da segunda')
  })

  it('swipes in attempt order', async () => {
    show(1)
    const stem = async (text: string) =>
      expect(await screen.findByTestId('stem')).toHaveTextContent(text)
    const swipe = (from: number, to: number) => {
      const area = screen.getByTestId('review-area')
      fireEvent.pointerDown(area, { clientX: from, clientY: 100 })
      fireEvent.pointerUp(area, { clientX: to, clientY: 100 })
    }

    await stem('Enunciado da segunda')
    swipe(300, 100)
    await stem('Enunciado da terceira')
    swipe(100, 300)
    await stem('Enunciado da segunda')
    swipe(100, 300)
    await stem('Enunciado da primeira')
  })

  it('marks a voided question as Anulada instead of right or wrong', async () => {
    await db.attempts.add({
      ...attempt,
      id: 'v',
      items: [
        // chose a different option than the stored answer (original 2)
        { question_id: 'q-void', option_order: [0, 1, 2, 3], response: 0, flagged: false },
        { question_id: 'q-void', option_order: [0, 1, 2, 3], response: null, flagged: false },
        { question_id: 'q-void', option_order: [0, 1, 2, 3], response: 2, flagged: false },
      ],
    })
    for (const index of [0, 1, 2]) {
      cleanup()
      render(
        <MemoryRouter initialEntries={[`/result/v/review/${index}`]}>
          <Routes>
            <Route path="/result/:id/review/:index" element={<Review />} />
          </Routes>
        </MemoryRouter>,
      )

      await screen.findByTestId('stem')
      expect(screen.getByText('Anulada — conta como acerto')).toBeInTheDocument()
      expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, null, null, null])
      expect(screen.queryByText(/Errada/)).not.toBeInTheDocument()
      expect(screen.queryByText(/Correta/)).not.toBeInTheDocument()
    }
  })

  it('goes back to the result of the same attempt', async () => {
    show(1)

    await userEvent.click(await screen.findByRole('button', { name: 'Voltar ao resultado' }))

    expect(await screen.findByText('Tela de resultado a')).toBeInTheDocument()
  })
})
