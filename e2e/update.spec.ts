import { expect, test, type Page } from '@playwright/test'
import { openHome, readAttempts } from './helpers'

const remainingSeconds = async (page: Page) => {
  const text = (await page.getByLabel('Tempo restante').textContent())!
  const [hours, minutes, seconds] = text.split(':').map(Number)
  return hours * 3600 + minutes * 60 + seconds
}

test('reload keeps attempt', async ({ page }) => {
  await openHome(page)
  await page.getByRole('button', { name: 'Simulado completo' }).click()

  for (const option of [0, 1, 2]) {
    await page.getByTestId('options').getByRole('button').nth(option).click()
    await page.getByRole('button', { name: 'Próxima' }).click()
  }
  await expect(page.getByText('4 de 40', { exact: true })).toBeVisible()
  const stem = await page.getByTestId('stem').textContent()
  const before = await remainingSeconds(page)
  const [attemptBefore] = await readAttempts(page)
  // options are shuffled, so the stored response is the original index of the tapped position
  const answered = attemptBefore.items.map((item) => item.response !== null)
  expect(answered).toEqual([true, true, true, ...Array<boolean>(37).fill(false)])

  await page.reload()

  await expect(page.getByText('4 de 40', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(stem!)
  const after = await remainingSeconds(page)
  expect(Math.abs(before - after)).toBeLessThanOrEqual(2)
  const [attemptAfter] = await readAttempts(page)
  expect(attemptAfter.id).toBe(attemptBefore.id)
  expect(attemptAfter.items).toEqual(attemptBefore.items)
  expect(attemptAfter.current_index).toBe(3)
})
