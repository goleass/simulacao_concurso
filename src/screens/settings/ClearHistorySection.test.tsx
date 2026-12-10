import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, type Attempt } from '@/db/db'
import { getSettings, updateSettings } from '@/db/settings'
import { makeStats } from '@/engine/fixtures'
import { ClearHistorySection } from './ClearHistorySection'

const attempt: Attempt = {
  id: 'a',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: 1000,
  finished_at: 2000,
  remaining_s: 0,
  items: [],
  current_index: 0,
  warnings: [],
  result: null,
}
const review = { question_id: 'q1', decision: 'approve' as const, comment: '', date: '2026-12-01' }

const seed = async () => {
  await updateSettings({ theme: 'dark' })
  await db.attempts.add(attempt)
  await db.stats.add(makeStats('q1'))
  await db.reviews.add(review)
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('ClearHistorySection', () => {
  it('asks for confirmation with exact text', async () => {
    await seed()
    const user = userEvent.setup()
    render(<ClearHistorySection />)
    await user.click(screen.getByRole('button', { name: 'Apagar histórico' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByText(
        'Apagar todo o histórico, estatísticas e decisões de revisão? Essa ação não pode ser desfeita.',
      ),
    ).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Apagar' })).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeVisible()
    // asking alone changes nothing
    expect(await db.attempts.count()).toBe(1)
  })

  it('cancel keeps every table', async () => {
    await seed()
    const user = userEvent.setup()
    render(<ClearHistorySection />)
    await user.click(screen.getByRole('button', { name: 'Apagar histórico' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await db.attempts.toArray()).toEqual([attempt])
    expect(await db.stats.toArray()).toEqual([makeStats('q1')])
    expect(await db.reviews.toArray()).toEqual([review])
    expect((await getSettings()).theme).toBe('dark')
  })

  it('Apagar empties the history tables and keeps settings', async () => {
    await seed()
    const user = userEvent.setup()
    render(<ClearHistorySection />)
    await user.click(screen.getByRole('button', { name: 'Apagar histórico' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Apagar' }))

    await waitFor(async () => expect(await db.attempts.count()).toBe(0))
    expect(await db.stats.count()).toBe(0)
    expect(await db.reviews.count()).toBe(0)
    expect((await getSettings()).theme).toBe('dark')
  })
})
