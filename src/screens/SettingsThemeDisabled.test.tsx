import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { updateSettings } from '@/db/settings'
import Settings from './Settings'

// AD-007: runs with the flag at its default (false). The enabled behaviour is covered by Settings.test.tsx.
beforeEach(async () => {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
  Element.prototype.scrollIntoView = () => {}
  document.documentElement.className = ''
  await db.delete()
  await db.open()
})

describe('Settings with the dark theme disabled (AD-007)', () => {
  it('renders no theme control but keeps every other control', async () => {
    await updateSettings({ theme: 'dark' })
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { name: 'Configurações' })).toBeVisible()
    expect(screen.queryByText('Tema')).toBeNull()
    expect(screen.queryByRole('radiogroup')).toBeNull()
    for (const name of ['Sistema', 'Claro', 'Escuro']) {
      expect(screen.queryByRole('radio', { name })).toBeNull()
    }
    expect(screen.getByRole('combobox', { name: 'Perfil de prova' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Tamanho da fonte' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'A−' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'A+' })).toBeVisible()
    expect(screen.getByRole('switch', { name: 'Usar só questões oficiais' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Exportar backup' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Importar backup' })).toBeVisible()
    expect(screen.getByRole('button', { name: /Apagar histórico/ })).toBeVisible()
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
