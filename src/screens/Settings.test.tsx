import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, type Attempt } from '@/db/db'
import { getSettings, updateSettings } from '@/db/settings'
import Home from './Home'
import Settings from './Settings'

// AD-007: these tests cover the enabled dark/system behaviour.
vi.mock('@/app/themeFlag', () => ({ DARK_THEME_ENABLED: true }))

const bank = vi.hoisted(() => ({ profiles: [] as { id: string; name: string }[] }))

vi.mock('@/data/bank', async (importActual) => {
  const actual = await importActual<typeof import('@/data/bank')>()
  bank.profiles.push(...actual.profiles)
  return { ...actual, profiles: bank.profiles }
})

const FIRST = 'Montenegro/RS 2026 — Nutricionista'
const SECOND = 'Segundo perfil de teste'

const useProfiles = (count: 1 | 2) => {
  bank.profiles.splice(1)
  if (count === 2) {
    bank.profiles.push({ ...bank.profiles[0], id: 'second-profile', name: SECOND })
  }
}

const inProgress: Attempt = {
  id: 'open-attempt',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: 1_700_000_000_000,
  finished_at: null,
  remaining_s: 0,
  items: [{ question_id: 'q1', option_order: [0, 1, 2, 3], response: 0, flagged: false }],
  current_index: 0,
  warnings: [],
  result: null,
}

const DIALOG_TEXT =
  'Há um simulado em andamento. Trocar de perfil descarta esse simulado. Continuar?'

const renderSettings = () =>
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(async () => {
  // Radix Select needs pointer-capture and scroll APIs that jsdom lacks.
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
  Element.prototype.scrollIntoView = () => {}
  useProfiles(2)
  document.documentElement.className = ''
  await db.delete()
  await db.open()
})

describe('Settings', () => {
  it('shows every settings control', async () => {
    renderSettings()
    expect(await screen.findByRole('heading', { name: 'Configurações' })).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Perfil de prova' })).toBeVisible()
    const theme = screen.getByRole('radiogroup', { name: 'Tema' })
    expect(within(theme).getAllByRole('radio').map((r) => r.getAttribute('id'))).toEqual([
      'theme-system',
      'theme-light',
      'theme-dark',
    ])
    expect(screen.getByRole('heading', { name: 'Tamanho da fonte' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'A−' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'A+' })).toBeVisible()
    expect(screen.getByRole('switch', { name: 'Usar só questões oficiais' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Backup' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Apagar histórico' })).toBeVisible()
  })

  it('lists one option per profile', async () => {
    const user = userEvent.setup()
    renderSettings()
    await user.click(await screen.findByRole('combobox', { name: 'Perfil de prova' }))
    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual([FIRST, SECOND])
  })

  it('stores selected profile when no attempt is in progress', async () => {
    const user = userEvent.setup()
    renderSettings()
    await user.click(await screen.findByRole('combobox', { name: 'Perfil de prova' }))
    await user.click(await screen.findByRole('option', { name: SECOND }))
    await waitFor(async () => expect((await getSettings()).active_profile_id).toBe('second-profile'))
    expect(screen.getByRole('combobox', { name: 'Perfil de prova' })).toHaveTextContent(SECOND)

    await user.click(screen.getByRole('link', { name: 'Início' }))
    expect(await screen.findByRole('heading', { level: 2, name: SECOND })).toBeVisible()
  })

  it('single profile is shown selected', async () => {
    useProfiles(1)
    const user = userEvent.setup()
    renderSettings()
    const trigger = await screen.findByRole('combobox', { name: 'Perfil de prova' })
    expect(trigger).toHaveTextContent(FIRST)
    await user.click(trigger)
    const options = await screen.findAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual([FIRST])
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
  })

  it('A+ and A− move the stored font size one step', async () => {
    const user = userEvent.setup()
    renderSettings()
    await user.click(await screen.findByRole('button', { name: 'A+' }))
    expect(await screen.findByLabelText('Tamanho atual')).toHaveTextContent('18 px')
    expect((await getSettings()).font_size).toBe(18)
    await user.click(screen.getByRole('button', { name: 'A−' }))
    await user.click(screen.getByRole('button', { name: 'A−' }))
    expect(screen.getByLabelText('Tamanho atual')).toHaveTextContent('14 px')
    expect((await getSettings()).font_size).toBe(14)
  })

  it('disables font buttons at the bounds', async () => {
    await updateSettings({ font_size: 22 })
    const { unmount } = renderSettings()
    expect(await screen.findByRole('button', { name: 'A+' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'A−' })).toBeEnabled()
    unmount()

    await updateSettings({ font_size: 14 })
    renderSettings()
    expect(await screen.findByRole('button', { name: 'A−' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'A+' })).toBeEnabled()
  })

  it('choosing a theme stores it and applies it to the page', async () => {
    const user = userEvent.setup()
    renderSettings()
    await user.click(await screen.findByRole('radio', { name: 'Escuro' }))
    await waitFor(async () => expect((await getSettings()).theme).toBe('dark'))
    expect(document.documentElement).toHaveClass('dark')
    await user.click(screen.getByRole('radio', { name: 'Claro' }))
    await waitFor(async () => expect((await getSettings()).theme).toBe('light'))
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('turning on official only stores the flag', async () => {
    const user = userEvent.setup()
    renderSettings()
    const toggle = await screen.findByRole('switch', { name: 'Usar só questões oficiais' })
    expect(toggle).not.toBeChecked()
    await user.click(toggle)
    await waitFor(async () => expect((await getSettings()).official_only).toBe(true))
    expect(toggle).toBeChecked()
  })

  it('shows the stored values after reopening the screen', async () => {
    await updateSettings({
      active_profile_id: 'second-profile',
      theme: 'dark',
      font_size: 20,
      official_only: true,
    })
    renderSettings()
    expect(await screen.findByRole('combobox', { name: 'Perfil de prova' })).toHaveTextContent(SECOND)
    expect(screen.getByRole('radio', { name: 'Escuro' })).toBeChecked()
    expect(screen.getByLabelText('Tamanho atual')).toHaveTextContent('20 px')
    expect(screen.getByRole('switch', { name: 'Usar só questões oficiais' })).toBeChecked()
  })

  it('confirms profile change and discards attempt', async () => {
    await db.attempts.add(inProgress)
    const stats = [{ question_id: 'q1', seen: 1, correct: 1, wrong: 0, last_seen_at: 1, correct_streak: 1, in_mistakes: false }]
    await db.stats.bulkAdd(stats)
    const user = userEvent.setup()
    renderSettings()
    await user.click(await screen.findByRole('combobox', { name: 'Perfil de prova' }))
    await user.click(await screen.findByRole('option', { name: SECOND }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(DIALOG_TEXT)).toBeVisible()
    // nothing changes before the user decides
    expect((await getSettings()).active_profile_id).toBe('montenegro-2026-nutritionist')
    expect(await db.attempts.count()).toBe(1)

    await user.click(within(dialog).getByRole('button', { name: 'Trocar perfil' }))
    await waitFor(async () => expect((await getSettings()).active_profile_id).toBe('second-profile'))
    expect(await db.attempts.count()).toBe(0)
    expect(await db.stats.toArray()).toEqual(stats)
    expect(screen.getByRole('combobox', { name: 'Perfil de prova' })).toHaveTextContent(SECOND)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('keeps profile and attempt when the profile change is cancelled', async () => {
    await db.attempts.add(inProgress)
    const user = userEvent.setup()
    renderSettings()
    await user.click(await screen.findByRole('combobox', { name: 'Perfil de prova' }))
    await user.click(await screen.findByRole('option', { name: SECOND }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect((await getSettings()).active_profile_id).toBe('montenegro-2026-nutritionist')
    expect(await db.attempts.toArray()).toEqual([inProgress])
    expect(screen.getByRole('combobox', { name: 'Perfil de prova' })).toHaveTextContent(FIRST)
  })
})
