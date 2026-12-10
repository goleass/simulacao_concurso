import { expect, test } from '@playwright/test'
import { openHome, trackErrors, updateSettings } from './helpers'

// AD-007: the dark theme is disabled (DARK_THEME_ENABLED = false in src/app/themeFlag.ts).
// To re-enable, set the flag to true and replace this test with one that drives the Settings theme control.
test('dark theme is disabled: no dark class and no theme control', async ({ page }) => {
  const errors = trackErrors(page)
  await page.emulateMedia({ colorScheme: 'dark' })
  await openHome(page)
  await updateSettings(page, { theme: 'dark' })
  await page.reload()
  await expect(page.locator('html')).not.toHaveClass(/dark/)

  await page.getByRole('link', { name: 'Configurações' }).click()
  await expect(page.getByRole('heading', { name: 'Configurações' })).toBeVisible()
  await expect(page.getByText('Tema', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('radio', { name: 'Escuro' })).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Perfil de prova' })).toBeVisible()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  expect(errors).toEqual([])
})
