import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PassagePanel } from './PassagePanel'

describe('PassagePanel', () => {
  it('toggles Mostrar texto and Ocultar texto', async () => {
    render(<PassagePanel title="Título do texto" content="Primeiro **parágrafo** do texto." />)
    expect(screen.getByRole('button', { name: 'Mostrar texto' })).toBeInTheDocument()
    expect(screen.queryByText('Título do texto')).not.toBeInTheDocument()
    expect(screen.queryByText('parágrafo')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar texto' }))
    expect(screen.getByRole('button', { name: 'Ocultar texto' })).toBeInTheDocument()
    expect(screen.getByText('Título do texto')).toBeInTheDocument()
    expect(screen.getByText('parágrafo').tagName).toBe('STRONG')

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar texto' }))
    expect(screen.getByRole('button', { name: 'Mostrar texto' })).toBeInTheDocument()
    expect(screen.queryByText('Título do texto')).not.toBeInTheDocument()
  })
})
