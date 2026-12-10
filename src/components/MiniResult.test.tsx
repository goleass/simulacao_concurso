import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { Attempt } from '@/db/db'
import { montenegro } from '@/engine/fixtures'
import { MiniResult } from './MiniResult'

// 10 items: portuguese 2 of 3, computing 1 of 4, specific_knowledge 3 of 3; overall 6 of 10.
const attempt: Attempt = {
  id: 'm',
  profile_id: montenegro.id,
  mode: 'mini',
  started_at: 1_800_000_000_000,
  finished_at: 1_800_000_000_000 + 12 * 60_000,
  remaining_s: 0,
  items: [],
  current_index: 0,
  warnings: [],
  result: {
    subjects: {
      portuguese: { correct: 2, total: 3, percent: 67 },
      computing: { correct: 1, total: 4, percent: 25 },
      specific_knowledge: { correct: 3, total: 3, percent: 100 },
    },
    overall: { correct: 6, total: 10, percent: 60 },
  },
}

const show = () =>
  render(
    <MemoryRouter>
      <MiniResult attempt={attempt} profile={montenegro} />
    </MemoryRouter>,
  )

describe('MiniResult', () => {
  it('shows percent per subject and overall', () => {
    show()

    const rows = within(screen.getByRole('list', { name: 'Acertos por matéria' })).getAllByRole(
      'listitem',
    )
    expect(rows.map((li) => li.textContent)).toEqual([
      'Língua Portuguesa: 67% (2 de 3)',
      'Informática: 25% (1 de 4)',
      'Conhecimentos Específicos: 100% (3 de 3)',
    ])
    expect(screen.getByText('Geral: 60% (6 de 10)')).toBeInTheDocument()
  })

  it('shows no status and no weighted grade', () => {
    const { container } = show()

    expect(screen.queryByText(/Aprovada/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Eliminada/)).not.toBeInTheDocument()
    expect(container).not.toHaveTextContent('de 80,00')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Resultado do mini-simulado')
  })
})
