import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, defaultSettings, type Attempt } from '@/db/db'
import { makeStats } from '@/engine/fixtures'
import Mistakes from './Mistakes'

vi.mock('@/data/bank', async (importActual) => {
  const { makeQuestion } = await import('@/engine/fixtures')
  return {
    ...(await importActual<typeof import('@/data/bank')>()),
    questions: [
      ...Array.from({ length: 12 }, (_, i) => makeQuestion({ id: `pt-${i}`, subject: 'portuguese' })),
      makeQuestion({ id: 'co-0', subject: 'computing' }),
      makeQuestion({ id: 'sk-0', subject: 'specific_knowledge' }),
      makeQuestion({ id: 'sk-draft', subject: 'specific_knowledge', status: 'draft' }),
    ],
  }
})

const flag = (...ids: string[]) =>
  db.stats.bulkPut(ids.map((id) => makeStats(id, { in_mistakes: true, correct_streak: 0 })))

const inProgress: Attempt = {
  id: 'old',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: Date.now(),
  finished_at: null,
  remaining_s: 0,
  items: [{ question_id: 'pt-0', option_order: [0, 1, 2, 3], response: null, flagged: false }],
  current_index: 0,
  warnings: [],
  result: null,
}

const show = () =>
  render(
    <MemoryRouter initialEntries={['/mistakes']}>
      <Routes>
        <Route path="/mistakes" element={<Mistakes />} />
        <Route path="/mistakes/:id" element={<p>Sessão de erros</p>} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.put({ ...defaultSettings })
})

describe('Mistakes', () => {
  it('shows notebook count per subject', async () => {
    // sk-draft is ineligible and the missing id is not in the bank: neither counts
    await flag('pt-0', 'pt-1', 'co-0', 'sk-draft', 'gone')
    await db.stats.put(makeStats('pt-2', { in_mistakes: false }))
    show()

    expect(await screen.findByText('3 questões no caderno de erros')).toBeInTheDocument()
    const rows = within(screen.getByRole('list', { name: 'Por matéria' })).getAllByRole('listitem')
    expect(rows.map((li) => li.textContent)).toEqual(['Língua Portuguesa: 2', 'Informática: 1'])
  })

  it('uses the singular for one question', async () => {
    await flag('sk-0')
    show()

    expect(await screen.findByText('1 questão no caderno de erros')).toBeInTheDocument()
  })

  it('shows the empty state and disables the button', async () => {
    await flag('sk-draft', 'gone')
    show()

    expect(await screen.findByText('Nenhuma questão no caderno de erros.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Refazer erros' })).toBeDisabled()
  })

  it('starts a session with up to 10 notebook questions', async () => {
    await flag(...Array.from({ length: 12 }, (_, i) => `pt-${i}`), 'sk-draft')
    await db.stats.put(makeStats('co-0', { in_mistakes: false }))
    show()

    await userEvent.click(await screen.findByRole('button', { name: 'Refazer erros' }))

    expect(await screen.findByText('Sessão de erros')).toBeInTheDocument()
    const [attempt] = await db.attempts.toArray()
    expect(attempt.mode).toBe('mistakes')
    expect(attempt.finished_at).toBeNull()
    expect(attempt.items).toHaveLength(10)
    const ids = attempt.items.map((i) => i.question_id)
    expect(new Set(ids).size).toBe(10)
    expect(ids.every((id) => /^pt-\d+$/.test(id))).toBe(true)
  })

  it('asks to discard the attempt in progress', async () => {
    await flag('pt-0', 'co-0')
    await db.attempts.add(inProgress)
    show()

    await userEvent.click(await screen.findByRole('button', { name: 'Refazer erros' }))

    expect(await screen.findByText('Descartar o simulado em andamento?')).toBeInTheDocument()
    expect(await db.attempts.toArray()).toEqual([inProgress])

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(await db.attempts.toArray()).toEqual([inProgress])

    await userEvent.click(screen.getByRole('button', { name: 'Refazer erros' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Descartar e começar' }))

    expect(await screen.findByText('Sessão de erros')).toBeInTheDocument()
    const attempts = await db.attempts.toArray()
    expect(attempts).toHaveLength(1)
    expect(attempts[0].mode).toBe('mistakes')
    expect(attempts[0].items.map((i) => i.question_id).sort()).toEqual(['co-0', 'pt-0'])
  })
})
