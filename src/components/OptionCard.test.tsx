import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { OptionCard } from './OptionCard'

describe('OptionCard', () => {
  it('shows letter and markdown text', () => {
    render(<OptionCard letter="C" text="Texto **forte** da opção" selected={false} onSelect={vi.fn()} />)
    const button = screen.getByRole('button')
    expect(button).toHaveTextContent('CTexto forte da opção')
    expect(screen.getByText('forte').tagName).toBe('STRONG')
  })

  it('selected state is announced', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <OptionCard letter="A" text="Uma" selected={false} onSelect={onSelect} />,
    )
    expect(screen.getByRole('button', { pressed: false })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledTimes(1)
    rerender(<OptionCard letter="A" text="Uma" selected onSelect={onSelect} />)
    expect(screen.getByRole('button', { pressed: true })).toBeInTheDocument()
  })
})
