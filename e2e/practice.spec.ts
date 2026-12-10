import { expect, test, type Page } from '@playwright/test'
import {
  bank,
  openHome,
  readAttempts,
  readStats,
  seedAndOpenHome,
  seedAttempt,
  trackErrors,
} from './helpers'

const startComputingPractice = async (page: Page) => {
  await openHome(page)
  await page.getByRole('button', { name: 'Treino' }).click()
  await page.getByRole('radio', { name: 'Informática' }).click()
  await page.getByRole('button', { name: 'Começar' }).click()
  await expect(page).toHaveURL(/\/practice\/.+/)
  await expect(page.getByText('1 de 5', { exact: true })).toBeVisible()
}

/** The displayed position (0 = A) of an original option index in the open attempt. */
const displayed = async (page: Page, itemIndex: number, original: number) => {
  const [attempt] = await readAttempts(page)
  return attempt.items[itemIndex].option_order.indexOf(original)
}

const questionOf = async (page: Page, itemIndex: number) => {
  const [attempt] = await readAttempts(page)
  return bank.find((q) => q.id === attempt.items[itemIndex].question_id)!
}

const options = (page: Page) => page.getByTestId('options').getByRole('button')

test('STD-06 wrong answer locks options and shows the correction', async ({ page }) => {
  const errors = trackErrors(page)
  await startComputingPractice(page)
  const question = await questionOf(page, 0)
  const wrong = (question.answer + 1) % 4
  const wrongPos = await displayed(page, 0, wrong)
  const rightPos = await displayed(page, 0, question.answer)

  await options(page).nth(wrongPos).click()

  await expect(options(page).nth(wrongPos)).toHaveAttribute('data-status', 'wrong')
  await expect(options(page).nth(rightPos)).toHaveAttribute('data-status', 'correct')
  for (let i = 0; i < 4; i++) await expect(options(page).nth(i)).toBeDisabled()
  await expect(page.getByText('Incorreta', { exact: true })).toBeVisible()
  await expect(
    page.getByText('Resposta correta: ' + 'ABCD'[question.answer] + '. Questão fixa usada nos testes de ponta a ponta.'),
  ).toBeVisible()
  await expect(page.getByText('Material de teste', { exact: true })).toBeVisible()
  const [attempt] = await readAttempts(page)
  expect(attempt.items[0].response).toBe(wrong)
  expect(errors).toEqual([])
})

test('STD-10 ending early leaves unanswered questions out of stats and notebook', async ({ page }) => {
  const errors = trackErrors(page)
  await startComputingPractice(page)
  const first = await questionOf(page, 0)
  await options(page).nth(await displayed(page, 0, (first.answer + 1) % 4)).click()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page.getByText('2 de 5', { exact: true })).toBeVisible()
  const second = await questionOf(page, 1)
  await options(page).nth(await displayed(page, 1, second.answer)).click()

  await page.getByRole('button', { name: 'Encerrar' }).click()

  await expect(page.getByText('2 respondidas, 1 acerto', { exact: true })).toBeVisible()
  const stats = await readStats(page)
  expect(stats.map((s) => [s.question_id, s.seen, s.correct, s.wrong, s.in_mistakes]).sort()).toEqual(
    [
      [first.id, 1, 0, 1, true],
      [second.id, 1, 1, 0, false],
    ].sort(),
  )
  await page.getByRole('link', { name: 'Início' }).click()
  await page.getByRole('button', { name: 'Refazer erros' }).click()
  await expect(page.getByText('1 questão no caderno de erros', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('STD-11 starting practice asks before discarding the attempt in progress', async ({ page }) => {
  await seedAndOpenHome(page, seedAttempt(10))
  await page.getByRole('button', { name: 'Treino' }).click()
  await page.getByRole('radio', { name: 'Informática' }).click()
  await page.getByRole('button', { name: 'Começar' }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(
    dialog.getByText('Você tem um simulado em andamento. Começar outro vai descartá-lo.'),
  ).toBeVisible()

  await dialog.getByRole('button', { name: 'Cancelar' }).click()

  await expect(dialog).toHaveCount(0)
  expect((await readAttempts(page)).map((a) => [a.id, a.mode])).toEqual([['seeded-attempt', 'mini']])

  await page.getByRole('button', { name: 'Começar' }).click()
  await dialog.getByRole('button', { name: 'Descartar e começar' }).click()

  await expect(page).toHaveURL(/\/practice\/.+/)
  await expect(page.getByText('1 de 5', { exact: true })).toBeVisible()
  const attempts = await readAttempts(page)
  expect(attempts).toHaveLength(1)
  expect(attempts[0].id).not.toBe('seeded-attempt')
  expect(attempts[0].mode).toBe('practice')
})

test('STD-12 reload resumes the same questions, option order and answers', async ({ page }) => {
  const errors = trackErrors(page)
  await startComputingPractice(page)
  const [before] = await readAttempts(page)
  const first = await questionOf(page, 0)
  const wrong = (first.answer + 1) % 4
  await options(page).nth(await displayed(page, 0, wrong)).click()
  await expect(page.getByText('Incorreta', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page.getByText('2 de 5', { exact: true })).toBeVisible()
  const second = await questionOf(page, 1)

  await page.reload()

  await expect(page).toHaveURL(`/practice/${before.id}`)
  await expect(page.getByText('2 de 5', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(second.stem)
  const [after] = await readAttempts(page)
  expect(after.items.map((i) => [i.question_id, i.option_order, i.response])).toEqual(
    before.items.map((i, n) => [i.question_id, i.option_order, n === 0 ? wrong : null]),
  )

  // and from Home, through the resume card
  await page.goto('/')
  await expect(page.getByText('1 de 5 respondidas', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Continuar treino' }).click()
  await expect(page).toHaveURL(`/practice/${before.id}`)
  await expect(page.getByText('2 de 5', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})
