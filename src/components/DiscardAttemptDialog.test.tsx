import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DiscardAttemptDialog } from './DiscardAttemptDialog'

function Harness({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(true)
  return <DiscardAttemptDialog open={open} onOpenChange={setOpen} onConfirm={onConfirm} />
}

describe('DiscardAttemptDialog', () => {
  it('shows discard message and both buttons', () => {
    render(<Harness onConfirm={vi.fn()} />)
    expect(
      screen.getByText('Você tem um simulado em andamento. Começar outro vai descartá-lo.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descartar e começar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
  })

  it('Cancelar closes without discarding', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('Descartar e começar confirms', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'Descartar e começar' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
})
