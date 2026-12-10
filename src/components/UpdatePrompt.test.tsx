import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UpdatePrompt } from './UpdatePrompt'

const mocks = vi.hoisted(() => ({ waiting: false, updateServiceWorker: vi.fn() }))

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => {
    const [needRefresh, setNeedRefresh] = useState(mocks.waiting)
    return {
      needRefresh: [needRefresh, setNeedRefresh],
      offlineReady: [false, vi.fn()],
      updateServiceWorker: mocks.updateServiceWorker,
    }
  },
}))

beforeEach(() => {
  mocks.waiting = false
  mocks.updateServiceWorker.mockReset()
})

describe('UpdatePrompt', () => {
  it('shows prompt when an update is waiting', () => {
    mocks.waiting = true
    render(<UpdatePrompt />)

    expect(screen.getByRole('status')).toHaveTextContent('Nova versão disponível')
    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agora não' })).toBeInTheDocument()
  })

  it('stays hidden when no update is waiting', () => {
    render(<UpdatePrompt />)

    expect(screen.queryByText('Nova versão disponível')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('update activates and reloads', async () => {
    mocks.waiting = true
    render(<UpdatePrompt />)

    await userEvent.click(screen.getByRole('button', { name: 'Atualizar' }))

    expect(mocks.updateServiceWorker).toHaveBeenCalledTimes(1)
    expect(mocks.updateServiceWorker).toHaveBeenCalledWith(true)
  })

  it('dismiss hides prompt without updating', async () => {
    mocks.waiting = true
    render(<UpdatePrompt />)

    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }))

    expect(screen.queryByText('Nova versão disponível')).not.toBeInTheDocument()
    expect(mocks.updateServiceWorker).not.toHaveBeenCalled()
  })
})
