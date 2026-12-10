import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import { getSettings, updateSettings } from '@/db/settings'
import Home from './Home'
import Settings from './Settings'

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
})
