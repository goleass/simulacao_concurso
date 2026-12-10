import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the Home screen with the Simulado completo button', async () => {
    render(<App />)
    expect(await screen.findByRole('button', { name: 'Simulado completo' })).toBeInTheDocument()
  })
})
