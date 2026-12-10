import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { PROFILE_NAME, openHome, readAttempts } from './helpers'

/** Loads Home online once and waits until the service worker controls the page. */
const loadOnline = async (page: Page) => {
  await openHome(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
}

/** Collects every request that fails and every response with an error status. */
const trackFailures = (page: Page) => {
  const failures: string[] = []
  page.on('requestfailed', (request) => failures.push(`failed ${request.url()}`))
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`)
  })
  return failures
}

/** Answers every question with the first option, opens the grid and finishes the attempt. */
const answerAllAndFinish = async (page: Page, total: number) => {
  await expect(page.getByText(`1 de ${total}`, { exact: true })).toBeVisible()
  for (let position = 1; position <= total; position++) {
    await expect(page.getByText(`${position} de ${total}`, { exact: true })).toBeVisible()
    await page.getByTestId('options').getByRole('button').first().click()
    await page.getByRole('button', { name: 'Próxima' }).click()
  }
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click()
}

const goOffline = (context: BrowserContext) => context.setOffline(true)

test('full exam offline', async ({ page, context }) => {
  await loadOnline(page)
  await goOffline(context)
  const failures = trackFailures(page)

  await page.reload()
  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Simulado completo' })).toBeVisible()

  await page.getByRole('button', { name: 'Simulado completo' }).click()
  await answerAllAndFinish(page, 40)

  const [attempt] = await readAttempts(page)
  await expect(page).toHaveURL(`/result/${attempt.id}`)
  expect(attempt.mode).toBe('full')
  expect(attempt.items).toHaveLength(40)
  expect(attempt.finished_at).not.toBeNull()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(failures).toEqual([])
})

test('deep link offline', async ({ page, context }) => {
  await loadOnline(page)
  await page.getByRole('button', { name: 'Mini-simulado' }).click()
  await page.getByRole('button', { name: '10 questões' }).click()
  await answerAllAndFinish(page, 10)
  const [attempt] = await readAttempts(page)
  await expect(page).toHaveURL(`/result/${attempt.id}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const heading = await page.getByRole('heading', { level: 1 }).textContent()

  await goOffline(context)
  const failures = trackFailures(page)
  await page.goto(`/result/${attempt.id}`)

  await expect(page).toHaveURL(`/result/${attempt.id}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading!)
  expect(failures).toEqual([])
})
