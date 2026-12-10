import { expect, test } from '@playwright/test'

test('shows the Simulado completo button', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')

  const button = page.getByRole('button', { name: 'Simulado completo' })
  await expect(button).toBeVisible()
  // rendered by the shadcn Button, not a bare <button>
  await expect(button).toHaveAttribute('data-slot', 'button')
  await expect(button).toHaveAttribute('data-variant', 'default')
  expect(errors).toEqual([])
})

test('shows app name and question count', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Simulados Nutri' })).toBeVisible()
  await expect(page.getByText('44 questões carregadas', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})
