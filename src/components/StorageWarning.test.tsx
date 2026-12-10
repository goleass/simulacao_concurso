import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import Home from '@/screens/Home'
import Settings from '@/screens/Settings'
import { StorageWarning } from './StorageWarning'

// AD-007: this test checks the theme default, which only exists while the dark theme is enabled.
vi.mock('@/app/themeFlag', () => ({ DARK_THEME_ENABLED: true }))

const WARNING = 'Não foi possível salvar dados neste navegador. O histórico não será guardado.'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('StorageWarning', () => {
  it('shows warning when IndexedDB fails', async () => {
    vi.spyOn(db, 'open').mockRejectedValue(new Error('IndexedDB is unavailable'))
    render(<StorageWarning />)

    expect(await screen.findByRole('alert')).toHaveTextContent(WARNING)
  })

  it('renders nothing when storage is available', async () => {
    render(<StorageWarning />)

    await waitFor(() => expect(db.isOpen()).toBe(true))
    expect(screen.queryByText(WARNING)).not.toBeInTheDocument()
  })

  it('Home stays usable with the warning when storage fails', async () => {
    vi.spyOn(db, 'open').mockRejectedValue(new Error('IndexedDB is unavailable'))
    vi.spyOn(db.settings, 'get').mockRejectedValue(new Error('IndexedDB is unavailable'))
    vi.spyOn(db.attempts, 'toArray').mockRejectedValue(new Error('IndexedDB is unavailable'))
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )

    expect(await screen.findByText(WARNING)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Simulado completo' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Mini-simulado' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'Configurações' })).toBeVisible()
  })

  const failStorage = () => {
    const unavailable = new Error('IndexedDB is unavailable')
    vi.spyOn(db, 'open').mockRejectedValue(unavailable)
    vi.spyOn(db.settings, 'get').mockRejectedValue(unavailable)
    vi.spyOn(db.attempts, 'toArray').mockRejectedValue(unavailable)
    vi.spyOn(db, 'transaction').mockRejectedValue(unavailable)
  }

  it('Home shows an error and keeps the buttons usable when starting fails', async () => {
    failStorage()
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Simulado completo' }))

    expect(await screen.findByText('Não foi possível iniciar o simulado. Tente novamente.')).toBeVisible()
    expect(screen.getByText(WARNING)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Simulado completo' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Mini-simulado' })).toBeEnabled()
  })

  it('Settings shows the defaults and the warning when storage fails', async () => {
    failStorage()
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    )

    expect(await screen.findByText(WARNING)).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Configurações' })).toBeVisible()
    expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked()
    expect(screen.getByLabelText('Tamanho atual')).toHaveTextContent('16 px')

    await userEvent.click(screen.getByRole('button', { name: 'A+' }))
    expect(screen.getByLabelText('Tamanho atual')).toHaveTextContent('18 px')
  })
})
