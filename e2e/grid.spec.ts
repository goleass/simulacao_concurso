import { expect, test, type Page } from '@playwright/test'
import {
  PROFILE_NAME,
  openHome,
  orderedQuestions,
  readAttempts,
  seedAndOpenHome,
  seedAttempt,
  type SeedAttempt,
} from './helpers'

const ID = 'seeded-attempt'

const openGrid = async (page: Page, attempt: SeedAttempt) => {
  await seedAndOpenHome(page, attempt)
  await page.goto(`/attempt/${attempt.id}/grid`)
}

/** `answered` of the first items get a response. */
const withAnswers = (size: number, answered: number) =>
  seedAttempt(
    size,
    {},
    Object.fromEntries(Array.from({ length: answered }, (_, i) => [i, { response: 0 }])),
  )

const finalizar = (page: Page) => page.getByRole('button', { name: 'Finalizar', exact: true })

test('grid groups squares by subject with three states', async ({ page }) => {
  await openGrid(
    page,
    seedAttempt(40, { mode: 'full' }, {
      0: { response: 0 },
      1: { flagged: true },
      2: { response: 1, flagged: true },
    }),
  )

  const groups = [
    ['Língua Portuguesa', 1, 5],
    ['Legislação Municipal', 6, 10],
    ['Legislação Específica', 11, 20],
    ['Informática', 21, 25],
    ['Raciocínio Lógico', 26, 30],
    ['Conhecimentos Específicos', 31, 40],
  ] as const
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(groups.map((g) => g[0]))
  for (const [name, from, to] of groups) {
    const squares = page.getByRole('group', { name }).getByRole('button')
    await expect(squares).toHaveText(
      Array.from({ length: to - from + 1 }, (_, i) => String(from + i)),
    )
  }

  await expect(page.getByRole('button', { name: 'Questão 1, respondida', exact: true })).toHaveAttribute('data-state', 'answered')
  await expect(page.getByRole('button', { name: 'Questão 2, em branco, marcada', exact: true })).toHaveAttribute('data-state', 'flagged')
  await expect(page.getByRole('button', { name: 'Questão 3, respondida, marcada', exact: true })).toHaveAttribute('data-state', 'flagged')
  await expect(page.getByRole('button', { name: 'Questão 4, em branco', exact: true })).toHaveAttribute('data-state', 'blank')
  await expect(page.locator('[data-state="answered"]')).toHaveCount(1)
  await expect(page.locator('[data-state="flagged"]')).toHaveCount(2)
  await expect(page.locator('[data-state="blank"]')).toHaveCount(37)
})

test('tapping a square opens that question', async ({ page }) => {
  await openGrid(page, seedAttempt(10))

  await page.getByRole('button', { name: 'Questão 7, em branco', exact: true }).click()

  await expect(page).toHaveURL(`/attempt/${ID}`)
  await expect(page.getByText('7 de 10', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(orderedQuestions[6].stem)
  expect((await readAttempts(page))[0].current_index).toBe(6)
})

test('finalizar dialog counts blanks', async ({ page }) => {
  await openGrid(page, withAnswers(10, 7))
  await finalizar(page).click()
  const dialog = page.getByRole('alertdialog')
  await expect(
    dialog.getByText('Finalizar o simulado? Você deixou 3 questões em branco.', { exact: true }),
  ).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Finalizar' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Voltar' })).toBeVisible()

  await openGrid(page, withAnswers(10, 10))
  await finalizar(page).click()
  await expect(
    page
      .getByRole('alertdialog')
      .getByText('Finalizar o simulado? Todas as questões foram respondidas.', { exact: true }),
  ).toBeVisible()
})

test('finalizar dialog wording for 1, 3 and 0 blanks', async ({ page }) => {
  const cases = [
    [9, 'Finalizar o simulado? Você deixou 1 questão em branco.'],
    [7, 'Finalizar o simulado? Você deixou 3 questões em branco.'],
    [10, 'Finalizar o simulado? Todas as questões foram respondidas.'],
  ] as const
  for (const [answered, text] of cases) {
    await openGrid(page, withAnswers(10, answered))
    await finalizar(page).click()
    await expect(page.getByRole('alertdialog').getByText(text, { exact: true })).toBeVisible()
  }
})

test('voltar keeps attempt in progress', async ({ page }) => {
  await openGrid(page, withAnswers(10, 7))
  await finalizar(page).click()

  await page.getByRole('alertdialog').getByRole('button', { name: 'Voltar' }).click()

  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(page).toHaveURL(`/attempt/${ID}/grid`)
  const [attempt] = await readAttempts(page)
  expect(attempt.finished_at).toBeNull()
  expect(attempt.result).toBeNull()
})

test('finalizar opens the result route', async ({ page }) => {
  await openGrid(page, withAnswers(10, 7))
  await finalizar(page).click()

  await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click()

  await expect(page).toHaveURL(`/result/${ID}`)
  const [attempt] = await readAttempts(page)
  expect(attempt.finished_at).not.toBeNull()
  expect(attempt.result).not.toBeNull()
})

test('finished attempt question route opens result', async ({ page }) => {
  await seedAndOpenHome(
    page,
    seedAttempt(10, {
      finished_at: 1_800_000_100_000,
      result: { subjects: {}, overall: { correct: 0, total: 10, percent: 0 } },
    }),
  )

  await page.goto(`/attempt/${ID}`)

  await expect(page).toHaveURL(`/result/${ID}`)
  await expect(page.getByRole('button', { name: 'Próxima' })).toHaveCount(0)
})

test('resume restores order answers and flags', async ({ page }) => {
  await openHome(page)
  await page.getByRole('button', { name: 'Simulado completo' }).click()
  const options = page.getByTestId('options').getByRole('button')
  await expect(page.getByText('1 de 40', { exact: true })).toBeVisible()

  const orders: string[][] = []
  const stems: string[] = []
  for (let i = 0; i < 3; i++) {
    stems.push(await page.getByTestId('stem').innerText())
    orders.push(await options.allInnerTexts())
    if (i === 0) await options.nth(2).click()
    if (i === 1) await page.getByRole('button', { name: 'Marcar', exact: true }).click()
    if (i < 2) await page.getByRole('button', { name: 'Próxima' }).click()
  }
  await expect(page.getByText('3 de 40', { exact: true })).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: 'Continuar simulado' }).click()

  await expect(page.getByText('3 de 40', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Tempo restante')).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(stems[2])
  expect(await options.allInnerTexts()).toEqual(orders[2])

  await page.getByRole('button', { name: 'Anterior' }).click()
  await expect(page.getByTestId('stem')).toHaveText(stems[1])
  expect(await options.allInnerTexts()).toEqual(orders[1])
  await expect(page.getByRole('button', { name: 'Desmarcar' })).toBeVisible()

  await page.getByRole('button', { name: 'Anterior' }).click()
  await expect(page.getByTestId('stem')).toHaveText(stems[0])
  expect(await options.allInnerTexts()).toEqual(orders[0])
  await expect(options.nth(2)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Marcar', exact: true })).toBeVisible()
})

test('home shows last grade after finishing a full exam', async ({ page }) => {
  await openHome(page)
  await page.getByRole('button', { name: 'Simulado completo' }).click()
  await page.getByRole('button', { name: 'Grade' }).click()
  await expect(page).toHaveURL(/\/grid$/)
  await finalizar(page).click()
  await expect(
    page.getByRole('alertdialog').getByText('Você deixou 40 questões em branco.'),
  ).toBeVisible()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click()
  await expect(page).toHaveURL(/\/result\//)

  await page.goto('/')

  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
  await expect(page.getByText('0,00 de 80 (Eliminada)', { exact: true })).toBeVisible()
  // every subject is at 0%, so the tie goes to the first subject in profile order
  await expect(page.getByText('Língua Portuguesa', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Continuar simulado' })).toHaveCount(0)
})

test('mini exam finishes without a countdown', async ({ page }) => {
  await openHome(page)
  await page.getByRole('button', { name: 'Mini-simulado' }).click()
  await page.getByRole('button', { name: '10 questões' }).click()
  await expect(page.getByText('1 de 10', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Tempo restante')).toHaveCount(0)
  await page.getByRole('button', { name: 'Grade' }).click()
  await expect(page.getByLabel('Tempo restante')).toHaveCount(0)
  await finalizar(page).click()
  await expect(
    page.getByRole('alertdialog').getByText('Finalizar o simulado? Você deixou 10 questões em branco.', { exact: true }),
  ).toBeVisible()

  await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click()

  await expect(page).toHaveURL(/\/result\//)
  const [attempt] = await readAttempts(page)
  expect(attempt.mode).toBe('mini')
  expect(attempt.finished_at).not.toBeNull()
  expect(attempt.remaining_s).toBe(0)
  expect(attempt.result).not.toBeNull()
})

const T0 = 1_800_000_000_000
const FULL = { mode: 'full', started_at: T0, remaining_s: 12600 } as const

test('expired attempt on the grid opens result', async ({ page }) => {
  await page.clock.install({ time: T0 })
  await seedAndOpenHome(page, seedAttempt(40, FULL))
  await page.clock.setSystemTime(T0 + 211 * 60 * 1000)

  await page.goto(`/attempt/${ID}/grid`)

  await expect(page).toHaveURL(`/result/${ID}`)
  const [attempt] = await readAttempts(page)
  expect(attempt.finished_at).not.toBeNull()
  expect(attempt.remaining_s).toBe(0)
  expect(attempt.result).not.toBeNull()
})

test('countdown reaching zero on the grid finishes once and opens result', async ({ page }) => {
  await page.clock.install({ time: T0 })
  await openGrid(page, seedAttempt(40, FULL))
  await expect(page.getByRole('heading', { name: 'Grade de questões' })).toBeVisible()

  await page.clock.fastForward((210 * 60 + 2) * 1000)

  await expect(page).toHaveURL(`/result/${ID}`)
  const attempts = await readAttempts(page)
  expect(attempts).toHaveLength(1)
  expect(attempts[0].finished_at).not.toBeNull()
  expect(attempts[0].remaining_s).toBe(0)
  expect(attempts[0].result).not.toBeNull()
})
