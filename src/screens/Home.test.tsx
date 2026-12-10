import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, type Attempt } from '@/db/db'
import Home from './Home'

// A bank with no questions makes assemble return zero items.
vi.mock('@/data/bank', async (importActual) => ({
  ...(await importActual<typeof import('@/data/bank')>()),
  questions: [],
}))

const inProgress: Attempt = {
  id: 'old',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: Date.now(),
  finished_at: null,
  remaining_s: 0,
  items: [
    { question_id: 'q1', option_order: [0, 1, 2, 3], response: 0, flagged: false },
    { question_id: 'q2', option_order: [0, 1, 2, 3], response: null, flagged: false },
  ],
  current_index: 1,
  warnings: [],
  result: null,
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.attempts.add(inProgress)
})

describe('Home', () => {
  it('zero questions shows the error and keeps the in-progress attempt', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: 'Simulado completo' }))
    await user.click(screen.getByRole('button', { name: 'Descartar e começar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não há questões disponíveis para este perfil.',
    )
    const saved = await db.attempts.toArray()
    expect(saved).toEqual([inProgress])
    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Continuar simulado' })).toHaveTextContent(
        '1 de 2 respondidas',
      ),
    )
  })

  it('zero questions on a mini start shows the error and keeps the in-progress attempt', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: 'Mini-simulado' }))
    await user.click(screen.getByRole('button', { name: 'Descartar e começar' }))
    await user.click(await screen.findByRole('button', { name: '10 questões' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não há questões disponíveis para este perfil.',
    )
    expect(await db.attempts.toArray()).toEqual([inProgress])
  })

  it('shows the mistakes label and resumes at the mistakes route', async () => {
    await db.attempts.clear()
    await db.attempts.add({ ...inProgress, id: 'm', mode: 'mistakes' })
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    const card = await screen.findByRole('region', { name: 'Continuar simulado' })
    expect(card).toHaveTextContent('Refazer erros')
    expect(card).toHaveTextContent('1 de 2 respondidas')
    expect(within(card).getByRole('link', { name: 'Continuar simulado' })).toHaveAttribute(
      'href',
      '/mistakes/m',
    )
  })

  it('resumes a full or mini attempt at the exam route', async () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    const card = await screen.findByRole('region', { name: 'Continuar simulado' })
    expect(card).toHaveTextContent('Mini-simulado')
    expect(within(card).getByRole('link', { name: 'Continuar simulado' })).toHaveAttribute(
      'href',
      '/attempt/old',
    )
  })

  it('shows the practice label and resumes at the practice route', async () => {
    await db.attempts.clear()
    await db.attempts.add({ ...inProgress, id: 'pr', mode: 'practice' })
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    const card = await screen.findByRole('region', { name: 'Continuar treino' })
    expect(card).toHaveTextContent('Treino')
    expect(card).toHaveTextContent('1 de 2 respondidas')
    expect(within(card).getByRole('link', { name: 'Continuar treino' })).toHaveAttribute(
      'href',
      '/practice/pr',
    )
  })

  it('opens the practice setup from the Treino button', async () => {
    await db.attempts.clear()
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/practice" element={<p>Configurar treino</p>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: 'Treino' }))

    expect(await screen.findByText('Configurar treino')).toBeInTheDocument()
  })

  it('opens the settings screen from the Configurações link', async () => {
    await db.attempts.clear()
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/settings" element={<p>Tela de configurações</p>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('link', { name: 'Configurações' }))

    expect(await screen.findByText('Tela de configurações')).toBeInTheDocument()
  })
})
