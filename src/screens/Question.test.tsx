import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { questions } from '@/data/bank'
import { createAttempt } from '@/db/attempts'
import { db, defaultSettings, type Attempt } from '@/db/db'
import Question from './Question'

const attempt: Attempt = {
  id: 'a',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: Date.now(),
  finished_at: null,
  remaining_s: 0,
  items: [
    {
      question_id: questions[0].id,
      option_order: [0, 1, 2, 3],
      response: 1,
      flagged: false,
    },
  ],
  current_index: 0,
  warnings: [],
  result: null,
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.settings.put({ ...defaultSettings })
  await createAttempt(attempt)
})

describe('Question', () => {
  it('failed write shows the error message and keeps the saved response selected', async () => {
    render(
      <MemoryRouter initialEntries={['/attempt/a']}>
        <Routes>
          <Route path="/attempt/:id" element={<Question />} />
        </Routes>
      </MemoryRouter>,
    )
    const options = await screen.findByTestId('options')
    const buttons = options.querySelectorAll('button')
    expect(buttons[1]).toHaveAttribute('aria-pressed', 'true')
    await db.attempts.delete('a')

    await userEvent.click(buttons[2])

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar sua resposta. Tente de novo.',
    )
    expect(buttons[1]).toHaveAttribute('aria-pressed', 'true')
    expect(buttons[2]).toHaveAttribute('aria-pressed', 'false')
  })
})
