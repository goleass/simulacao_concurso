import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import Home from '@/screens/Home'
import { StorageWarning } from './StorageWarning'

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
})
