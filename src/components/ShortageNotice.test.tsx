import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ShortageNotice } from './ShortageNotice'

const warnings = [
  'Faltam 3 questões de Legislação Municipal',
  'Faltam 1 questões de Informática',
]

describe('ShortageNotice', () => {
  it('lists each warning', () => {
    render(<ShortageNotice warnings={warnings} onStart={vi.fn()} />)
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items.map((li) => li.textContent)).toEqual(warnings)
  })

  it('Começar starts the exam', async () => {
    const onStart = vi.fn()
    render(<ShortageNotice warnings={warnings} onStart={onStart} />)
    await userEvent.click(screen.getByRole('button', { name: 'Começar' }))
    expect(onStart).toHaveBeenCalledTimes(1)
  })
})
