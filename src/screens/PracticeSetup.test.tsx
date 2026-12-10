import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, defaultSettings, type Attempt } from '@/db/db'
import { montenegro } from '@/engine/fixtures'
import PracticeSetup from './PracticeSetup'

vi.mock('@/data/bank', async (importActual) => {
  const { makeQuestion } = await import('@/engine/fixtures')
  return {
    ...(await importActual<typeof import('@/data/bank')>()),
    questions: [
      ...Array.from({ length: 3 }, (_, i) =>
        makeQuestion({ id: `co-${i}`, subject: 'computing', topic: 'windows' }),
      ),
      makeQuestion({ id: 'co-draft', subject: 'computing', topic: 'email', status: 'draft' }),
    ],
  }
})

const topicsFile = JSON.parse(readFileSync('data/topics.json', 'utf8')) as {
  subject: string
  topic: string
  name: string
}[]

const inProgress: Attempt = {
  id: 'old',
  profile_id: montenegro.id,
  mode: 'mini',
  started_at: 1,
  finished_at: null,
  remaining_s: 0,
  items: [{ question_id: 'co-0', option_order: [0, 1, 2, 3], response: null, flagged: false }],
  current_index: 0,
  warnings: [],
  result: null,
}

const show = () =>
  render(
    <MemoryRouter initialEntries={['/practice']}>
      <Routes>
        <Route path="/practice" element={<PracticeSetup />} />
        <Route path="/practice/:id" element={<p>Sessão de treino</p>} />
      </Routes>
    </MemoryRouter>,
  )

const radioNames = () =>
  screen.getAllByRole('radio').map((r) => document.querySelector(`label[for="${r.id}"]`)!.textContent)

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.put({ ...defaultSettings })
})

describe('PracticeSetup', () => {
  it('STD-01 lists profile subjects then all-topics plus subject topics', async () => {
    show()
    await screen.findByRole('heading', { name: 'Treino' })

    expect(radioNames()).toEqual(montenegro.components.map((c) => c.name))
    expect(radioNames()).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'Começar' })).toBeDisabled()

    await userEvent.click(screen.getByRole('radio', { name: 'Informática' }))

    const computing = topicsFile.filter((t) => t.subject === 'computing').map((t) => t.name)
    expect(computing).toHaveLength(8)
    const topicGroup = screen.getByRole('radiogroup', { name: 'Tópico' })
    expect(
      Array.from(topicGroup.querySelectorAll('[role="radio"]')).map(
        (r) => document.querySelector(`label[for="${r.id}"]`)!.textContent,
      ),
    ).toEqual(['Todos os tópicos', ...computing])
    expect(screen.getByRole('radio', { name: 'Todos os tópicos' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Começar' })).toBeEnabled()
  })

  it('AD-006 practice by subject lists only the profile subjects, not general_knowledge or other_municipal_law', async () => {
    show()
    await screen.findByRole('heading', { name: 'Treino' })
    expect(radioNames()).toHaveLength(6)
    expect(screen.queryByRole('radio', { name: 'Conhecimentos Gerais' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Legislação de Outros Municípios' })).not.toBeInTheDocument()
  })

  it('STD-05 empty filter shows message and creates no attempt', async () => {
    show()
    await userEvent.click(await screen.findByRole('radio', { name: 'Língua Portuguesa' }))

    await userEvent.click(screen.getByRole('button', { name: 'Começar' }))

    expect(await screen.findByText('Nenhuma questão disponível para este filtro.')).toBeInTheDocument()
    expect(screen.queryByText('Sessão de treino')).not.toBeInTheDocument()
    expect(await db.attempts.count()).toBe(0)
  })

  it('STD-05 a topic without eligible questions is also empty', async () => {
    show()
    await userEvent.click(await screen.findByRole('radio', { name: 'Informática' }))
    const emailName = topicsFile.find((t) => t.subject === 'computing' && t.topic === 'email')!.name
    await userEvent.click(screen.getByRole('radio', { name: emailName }))

    await userEvent.click(screen.getByRole('button', { name: 'Começar' }))

    expect(await screen.findByText('Nenhuma questão disponível para este filtro.')).toBeInTheDocument()
    expect(await db.attempts.count()).toBe(0)
  })

  it('STD-01 starting opens the new practice session for the chosen subject', async () => {
    show()
    await userEvent.click(await screen.findByRole('radio', { name: 'Informática' }))

    await userEvent.click(screen.getByRole('button', { name: 'Começar' }))

    expect(await screen.findByText('Sessão de treino')).toBeInTheDocument()
    const [attempt] = await db.attempts.toArray()
    expect(attempt.mode).toBe('practice')
    expect(attempt.items.map((i) => i.question_id).sort()).toEqual(['co-0', 'co-1', 'co-2'])
  })

  it('STD-11 confirming discards the attempt in progress and starts practice', async () => {
    await db.attempts.add(inProgress)
    show()
    await userEvent.click(await screen.findByRole('radio', { name: 'Informática' }))

    await userEvent.click(screen.getByRole('button', { name: 'Começar' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Você tem um simulado em andamento. Começar outro vai descartá-lo.')
    expect((await db.attempts.toArray()).map((a) => a.id)).toEqual(['old'])

    await userEvent.click(screen.getByRole('button', { name: 'Descartar e começar' }))

    expect(await screen.findByText('Sessão de treino')).toBeInTheDocument()
    const attempts = await db.attempts.toArray()
    expect(attempts).toHaveLength(1)
    expect(attempts[0].id).not.toBe('old')
    expect(attempts[0].mode).toBe('practice')
  })

  it('STD-11 the dialog calls a practice in progress a treino', async () => {
    await db.attempts.add({ ...inProgress, mode: 'practice' })
    show()
    await userEvent.click(await screen.findByRole('radio', { name: 'Informática' }))

    await userEvent.click(screen.getByRole('button', { name: 'Começar' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Treino em andamento')
    expect(dialog).toHaveTextContent('Você tem um treino em andamento. Começar outro vai descartá-lo.')
    expect(dialog).not.toHaveTextContent('simulado')
  })

  it('STD-11 cancelling keeps the attempt in progress', async () => {
    await db.attempts.add(inProgress)
    show()
    await userEvent.click(await screen.findByRole('radio', { name: 'Informática' }))
    await userEvent.click(screen.getByRole('button', { name: 'Começar' }))
    await screen.findByRole('alertdialog')

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect((await db.attempts.toArray()).map((a) => a.id)).toEqual(['old'])
  })
})
