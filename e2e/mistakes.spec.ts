import { expect, test, type Page } from '@playwright/test'
import {
  PROFILE_NAME,
  bank,
  notebookStats,
  openHome,
  putStats,
  readAttempts,
  readStats,
  trackErrors,
} from './helpers'

const NOTEBOOK = ['e2e-pt-3', 'e2e-ml-1', 'e2e-co-2']

const seedNotebook = async (page: Page, ids: string[]) => {
  await openHome(page)
  await putStats(page, ids.map(notebookStats))
  await page.reload()
  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
}

/** The last answer of a session goes straight to the summary, so no verdict is checked here.
 * Taps the correct (or, with `wrong`, the first incorrect) option of the question on screen. */
const answerCurrent = async (page: Page, wrong = false) => {
  const stem = await page.getByTestId('stem').innerText()
  const question = bank.find((q) => q.stem === stem)!
  const index = wrong ? question.options.findIndex((_, i) => i !== question.answer) : question.answer
  await page.getByTestId('options').getByRole('button', { name: question.options[index] }).click()
}

const startFromHome = async (page: Page) => {
  await page.getByRole('button', { name: 'Refazer erros' }).click()
  await page.getByRole('button', { name: 'Refazer erros' }).click()
}

test('Home Refazer erros opens the notebook', async ({ page }) => {
  const errors = trackErrors(page)
  await seedNotebook(page, NOTEBOOK)

  await page.getByRole('button', { name: 'Refazer erros' }).click()

  await expect(page).toHaveURL('/mistakes')
  await expect(page.getByRole('heading', { name: 'Caderno de erros' })).toBeVisible()
  await expect(page.getByText('3 questões no caderno de erros', { exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Por matéria' }).getByRole('listitem')).toHaveText([
    'Língua Portuguesa: 1',
    'Legislação Municipal: 1',
    'Informática: 1',
  ])
  expect(errors).toEqual([])
})

test('a session drills only notebook questions and ends with the summary', async ({ page }) => {
  await seedNotebook(page, NOTEBOOK)
  await startFromHome(page)

  await expect(page.getByText('1 de 3', { exact: true })).toBeVisible()
  const [attempt] = await readAttempts(page)
  expect(attempt.items.map((i) => i.question_id).sort()).toEqual([...NOTEBOOK].sort())

  await answerCurrent(page)
  await expect(page.getByText('Correta', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await answerCurrent(page, true)
  await expect(page.getByText('Incorreta', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await answerCurrent(page)
  // the last correction shows first; the summary waits for "Ver resumo"
  await expect(page.getByText('Correta', { exact: true })).toBeVisible()
  await expect(page.getByText('2 de 3 acertos', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Ver resumo' }).click()

  await expect(page.getByText('2 de 3 acertos', { exact: true })).toBeVisible()
  const stats = await readStats(page)
  expect(stats.filter((s) => s.wrong === 2).length).toBe(1)
  expect(stats.filter((s) => s.correct === 1 && s.correct_streak === 1).length).toBe(2)
  expect(stats.every((s) => s.seen === 2 && s.in_mistakes)).toBe(true)
})

test('a question answered right in two consecutive sessions leaves the notebook', async ({
  page,
}) => {
  await seedNotebook(page, ['e2e-pt-3'])
  await startFromHome(page)
  await answerCurrent(page)
  await page.getByRole('button', { name: 'Ver resumo' }).click()
  await expect(page.getByText('1 de 1 acerto', { exact: true })).toBeVisible()
  expect((await readStats(page))[0]).toMatchObject({ correct_streak: 1, in_mistakes: true })

  await page.getByRole('link', { name: 'Caderno de erros' }).click()
  await expect(page.getByText('1 questão no caderno de erros', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Refazer erros' }).click()
  await answerCurrent(page)
  await page.getByRole('button', { name: 'Ver resumo' }).click()
  await expect(page.getByText('1 de 1 acerto', { exact: true })).toBeVisible()
  expect((await readStats(page))[0]).toMatchObject({ correct_streak: 2, in_mistakes: false })

  await page.getByRole('link', { name: 'Caderno de erros' }).click()
  await expect(page.getByText('Nenhuma questão no caderno de erros.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Refazer erros' })).toBeDisabled()
})
