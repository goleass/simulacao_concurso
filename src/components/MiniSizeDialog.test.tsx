import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MiniSizeDialog } from './MiniSizeDialog'

describe('MiniSizeDialog', () => {
  it('asks Quantas questões with 10 and 20', () => {
    render(<MiniSizeDialog open onOpenChange={vi.fn()} onPick={vi.fn()} />)
    expect(screen.getByRole('dialog', { name: 'Quantas questões?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '10 questões' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '20 questões' })).toBeInTheDocument()
  })

  it('picking 20 reports 20', async () => {
    const onPick = vi.fn()
    render(<MiniSizeDialog open onOpenChange={vi.fn()} onPick={onPick} />)
    await userEvent.click(screen.getByRole('button', { name: '20 questões' }))
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(onPick).toHaveBeenCalledWith(20)
  })
})
