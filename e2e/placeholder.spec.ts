import { expect, test } from '@playwright/test'

test('shows the Começar button', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Começar' })).toBeVisible()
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
  await expect(page.getByText('44 questões carregadas')).toBeVisible()
  expect(errors).toEqual([])
})
