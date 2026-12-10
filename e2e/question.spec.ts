import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  openHome,
  orderedQuestions,
  readAttempts,
  readSettings,
  seedAndOpenHome,
  seedAttempt,
  updateSettings,
  type SeedAttempt,
} from './helpers'

const ID = 'seeded-attempt'

const openSeeded = async (page: Page, attempt: SeedAttempt) => {
  await seedAndOpenHome(page, attempt)
  await page.goto(`/attempt/${attempt.id}`)
}

/** Drags from the middle of the stem, `dx` px horizontally and `dy` px vertically. */
const swipe = async (page: Page, dx: number, dy = 5) => {
  const box = (await page.getByTestId('stem').boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 })
  await page.mouse.move(x + dx, y + dy, { steps: 4 })
  await page.mouse.up()
}

const shows = async (page: Page, position: number, total: number) => {
  await expect(page.getByText(`${position} de ${total}`, { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(orderedQuestions[position - 1].stem)
}

test('next and swipe left advance and save index', async ({ page }) => {
  await openSeeded(page, seedAttempt(10))
  await shows(page, 1, 10)

  await page.getByRole('button', { name: 'Próxima' }).click()
  await shows(page, 2, 10)
  expect((await readAttempts(page))[0].current_index).toBe(1)

  // a swipe shorter than 60 px does nothing
  await swipe(page, -40)
  await shows(page, 2, 10)

  await swipe(page, -120)
  await shows(page, 3, 10)
  await expect.poll(async () => (await readAttempts(page))[0].current_index).toBe(2)

  await page.reload()
  await shows(page, 3, 10)

  // on the last question Próxima opens the grid
  await openSeeded(page, seedAttempt(10, { current_index: 9 }))
  await shows(page, 10, 10)
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page).toHaveURL(`/attempt/${ID}/grid`)
})

test('previous and swipe right go back and are disabled on first', async ({ page }) => {
  await openSeeded(page, seedAttempt(10))
  await shows(page, 1, 10)
  await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled()
  await swipe(page, 120)
  await shows(page, 1, 10)

  await openSeeded(page, seedAttempt(10, { current_index: 3 }))
  await shows(page, 4, 10)
  await expect(page.getByRole('button', { name: 'Anterior' })).toBeEnabled()
  await page.getByRole('button', { name: 'Anterior' }).click()
  await shows(page, 3, 10)
  expect((await readAttempts(page))[0].current_index).toBe(2)

  await swipe(page, 120)
  await shows(page, 2, 10)
  await expect.poll(async () => (await readAttempts(page))[0].current_index).toBe(1)
})

test('marcar toggles desmarcar and persists', async ({ page }) => {
  await openSeeded(page, seedAttempt(10))

  await page.getByRole('button', { name: 'Marcar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Desmarcar' })).toBeVisible()
  expect((await readAttempts(page))[0].items[0].flagged).toBe(true)

  await page.reload()
  await expect(page.getByRole('button', { name: 'Desmarcar' })).toBeVisible()

  await page.getByRole('button', { name: 'Desmarcar' }).click()
  await expect(page.getByRole('button', { name: 'Marcar', exact: true })).toBeVisible()
  expect((await readAttempts(page))[0].items[0].flagged).toBe(false)
})

test('answer and clear survive reload', async ({ page }) => {
  // displayed B is original option 0 under this order
  await openSeeded(page, seedAttempt(10, {}, { 0: { option_order: [2, 0, 3, 1] } }))
  await updateSettings(page, { font_size: 20 })
  await page.reload()
  const fontOf = (target: Locator) => target.evaluate((el) => getComputedStyle(el).fontSize)
  expect(await fontOf(page.getByTestId('stem'))).toBe('20px')
  expect(await fontOf(page.getByTestId('options').getByRole('button').first())).toBe('20px')
  const options = page.getByTestId('options').getByRole('button')
  const first = orderedQuestions[0]
  await expect(options.nth(1)).toContainText(first.options[0])

  await options.nth(1).click()
  await expect(options.nth(1)).toHaveAttribute('aria-pressed', 'true')
  expect((await readAttempts(page))[0].items[0].response).toBe(0)

  await page.reload()
  await expect(options.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(options.nth(0)).toHaveAttribute('aria-pressed', 'false')

  await options.nth(1).click()
  await expect(options.nth(1)).toHaveAttribute('aria-pressed', 'false')
  expect((await readAttempts(page))[0].items[0].response).toBeNull()

  await page.reload()
  await expect(options.nth(1)).toHaveAttribute('aria-pressed', 'false')
})

test('touch targets are at least 48px', async ({ page }) => {
  // first fixture question has a passage, so every control is on screen once expanded
  await openSeeded(page, seedAttempt(40, { mode: 'full', started_at: Date.now() }))
  await page.getByRole('button', { name: 'Mostrar texto' }).click()
  await expect(page.getByRole('button', { name: 'Ocultar texto' })).toBeVisible()

  const controls = page.locator('button:visible, a:visible')
  // Anterior, Marcar, Próxima, A−, A+, Grade, Ocultar texto, 4 options
  await expect(controls).toHaveCount(11)
  const sizes = await controls.evaluateAll((els) =>
    els.map((el) => {
      const box = el.getBoundingClientRect()
      return { name: (el.textContent ?? '').trim().slice(0, 20), w: box.width, h: box.height }
    }),
  )
  for (const size of sizes) {
    expect(size.w, `${size.name} width`).toBeGreaterThanOrEqual(48)
    expect(size.h, `${size.name} height`).toBeGreaterThanOrEqual(48)
  }
})

test('no horizontal scroll at 360 and 430', async ({ page }) => {
  await openSeeded(page, seedAttempt(40, { mode: 'full', started_at: Date.now() }))
  await page.getByRole('button', { name: 'Mostrar texto' }).click()
  for (const width of [360, 430]) {
    await page.setViewportSize({ width, height: 800 })
    const layout = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      overflowing: Array.from(document.querySelectorAll('header, main, footer, button')).filter(
        (el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5,
      ).length,
    }))
    expect(layout.client, `client at ${width}`).toBe(width)
    expect(layout.scroll, `scrollWidth at ${width}`).toBeLessThanOrEqual(width)
    expect(layout.overflowing, `overflowing elements at ${width}`).toBe(0)
  }
})

test('back button returns home keeping attempt', async ({ page }) => {
  await openHome(page)
  await page.getByRole('button', { name: 'Mini-simulado' }).click()
  await page.getByRole('button', { name: '10 questões' }).click()
  await expect(page.getByText('1 de 10', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page.getByText('2 de 10', { exact: true })).toBeVisible()

  await page.goBack()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('region', { name: 'Continuar simulado' })).toBeVisible()
  const attempts = await readAttempts(page)
  expect(attempts).toHaveLength(1)
  expect(attempts[0].finished_at).toBeNull()
  expect(attempts[0].current_index).toBe(1)
})

const T0 = 1_800_000_000_000
const FULL = { mode: 'full', started_at: T0, remaining_s: 12600 } as const

test('timer reaching zero opens result', async ({ page }) => {
  await page.clock.install({ time: T0 })
  await openSeeded(page, seedAttempt(40, FULL))
  await expect(page.getByLabel('Tempo restante')).toBeVisible()

  await page.clock.fastForward((210 * 60 + 2) * 1000)

  await expect(page).toHaveURL(`/result/${ID}`)
  const [attempt] = await readAttempts(page)
  expect(attempt.finished_at).not.toBeNull()
  expect(attempt.remaining_s).toBe(0)
  expect(attempt.result).not.toBeNull()
})

test('reopen after expiry opens result', async ({ page }) => {
  await page.clock.install({ time: T0 })
  await seedAndOpenHome(page, seedAttempt(40, FULL))
  await page.clock.setSystemTime(T0 + 211 * 60 * 1000)

  await page.goto(`/attempt/${ID}`)

  await expect(page).toHaveURL(`/result/${ID}`)
  const [attempt] = await readAttempts(page)
  expect(attempt.finished_at).not.toBeNull()
  expect(attempt.remaining_s).toBe(0)
  expect(attempt.result).not.toBeNull()
})

test('shuffled options store the original index and score correct', async ({ page }) => {
  // option_order [2, 0, 3, 1]: the answer of the first fixture question (original 1) is shown 4th
  await openSeeded(page, seedAttempt(10, {}, { 0: { option_order: [2, 0, 3, 1] } }))
  const first = orderedQuestions[0]
  const options = page.getByTestId('options').getByRole('button')
  await expect(options.nth(3)).toContainText(first.options[1])

  await options.nth(3).click()

  await expect(options.nth(3)).toHaveAttribute('aria-pressed', 'true')
  const stored = (await readAttempts(page))[0].items[0].response
  expect(stored).toBe(1)
  expect(stored).not.toBe(3)

  await page.getByRole('button', { name: 'Grade' }).click()
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click()
  await expect(page).toHaveURL(`/result/${ID}`)
  const [attempt] = await readAttempts(page)
  expect(
    (attempt.result as { subjects: Record<string, { correct: number }> }).subjects.portuguese
      .correct,
  ).toBe(1)
})

test('A+ and A− resize stem passage and options within 14 to 22', async ({ page }) => {
  await openSeeded(page, seedAttempt(10))
  await page.getByRole('button', { name: 'Mostrar texto' }).click()
  const fontOf = (target: Locator) => target.evaluate((el) => getComputedStyle(el).fontSize)
  const passageText = page.getByRole('heading', { level: 3 }).locator('xpath=following-sibling::*[1]')
  const expectSize = async (px: number) => {
    const firstOption = page.getByTestId('options').getByRole('button').first()
    await expect.poll(() => fontOf(page.getByTestId('stem'))).toBe(`${px}px`)
    await expect.poll(() => fontOf(passageText)).toBe(`${px}px`)
    await expect.poll(() => fontOf(firstOption)).toBe(`${px}px`)
    await expect.poll(async () => (await readSettings(page)).font_size).toBe(px)
  }
  await expectSize(16)

  await page.getByRole('button', { name: 'A+' }).click()
  await expectSize(18)
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'A+' }).click()
  await expectSize(22)
  await expect(page.getByRole('button', { name: 'A+' })).toBeDisabled()

  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'A−' }).click()
  await expectSize(14)
  await expect(page.getByRole('button', { name: 'A−' })).toBeDisabled()
})

test('Grade button opens the grid', async ({ page }) => {
  await openSeeded(page, seedAttempt(10))

  await page.getByRole('button', { name: 'Grade' }).click()

  await expect(page).toHaveURL(`/attempt/${ID}/grid`)
  await expect(page.getByRole('heading', { name: 'Grade de questões' })).toBeVisible()
})

test('resumed countdown shows the time minus the gap', async ({ page }) => {
  await page.clock.install({ time: T0 })
  await seedAndOpenHome(page, seedAttempt(40, FULL))
  // the app was closed for two hours
  await page.clock.pauseAt(T0 + 2 * 3600 * 1000)

  await page.goto('/')
  await expect(page.getByText('Tempo restante: 1:30:00', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Continuar simulado' }).click()

  await expect(page.getByLabel('Tempo restante')).toHaveText('1:30:00')
})
