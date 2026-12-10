import { expect, test, type Page } from '@playwright/test'
import {
  PROFILE_NAME,
  orderedQuestions,
  readAttempts,
  seedAndOpenHome,
  seedAttempt,
  trackErrors,
} from './helpers'

const ID = 'seeded-attempt'
const START = 1_800_000_000_000

// Hand calculation over the fixture bank, with identity option order (response = answer):
// portuguese 5/5 = 7,50; municipal law 5/5 = 7,50; specific law 4/10 = 7,00; computing 0/5;
// logical reasoning 0/5; specific knowledge 4/10 = 16,00. Total 38,00.
const CORRECT_PER_SUBJECT: Record<string, number> = {
  portuguese: 5,
  municipal_law_montenegro: 5,
  specific_law: 4,
  computing: 0,
  logical_reasoning: 0,
  specific_knowledge: 4,
}

/** A full attempt over the 40 first fixture questions with the hand-calculated answers. */
const fullAttempt = () => {
  const taken: Record<string, number> = {}
  const responses: Record<number, { response: number }> = {}
  orderedQuestions.slice(0, 40).forEach((q, i) => {
    taken[q.subject] = (taken[q.subject] ?? 0) + 1
    if (taken[q.subject] <= CORRECT_PER_SUBJECT[q.subject]) responses[i] = { response: q.answer }
  })
  return seedAttempt(40, { mode: 'full', started_at: START, remaining_s: 12600 }, responses)
}

const finishFromHome = async (page: Page) => {
  await page.clock.install({ time: START + 65 * 60_000 })
  await seedAndOpenHome(page, fullAttempt())
  await page.getByRole('link', { name: 'Continuar simulado' }).click()
  await page.getByRole('button', { name: 'Grade' }).click()
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Finalizar' }).click()
}

test('finishing a full exam opens its result', async ({ page }) => {
  const errors = trackErrors(page)
  await finishFromHome(page)

  await expect(page).toHaveURL(`/result/${ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Eliminada')
  await expect(page.getByText('38,00 de 80,00', { exact: true })).toBeVisible()
  await expect(page.getByText('Tempo gasto: 1h 05min', { exact: true })).toBeVisible()
  const reasons = page.getByRole('list', { name: 'Motivos' }).getByRole('listitem')
  await expect(reasons).toHaveText([
    'Informática: 0 acertos, mínimo 1',
    'Raciocínio Lógico: 0 acertos, mínimo 1',
    'Conhecimentos Específicos: 4 acertos, mínimo 5',
    'Total 38,00, mínimo 40',
  ])
  expect(errors).toEqual([])
})

test('reload keeps the same result', async ({ page }) => {
  await finishFromHome(page)
  await expect(page.getByText('38,00 de 80,00', { exact: true })).toBeVisible()
  const [before] = await readAttempts(page)

  await page.reload()

  await expect(page).toHaveURL(`/result/${ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Eliminada')
  await expect(page.getByText('38,00 de 80,00', { exact: true })).toBeVisible()
  const [attempt] = await readAttempts(page)
  expect(attempt.finished_at).toBe(before.finished_at)
  expect(attempt.result).toEqual(before.result)
})

test('unknown attempt redirects to Inicio', async ({ page }) => {
  await page.goto('/result/does-not-exist')

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
})

test('review opens the first question', async ({ page }) => {
  await finishFromHome(page)

  await page.getByRole('button', { name: 'Revisar questões' }).click()

  await expect(page).toHaveURL(`/result/${ID}/review/0`)
  await expect(page.getByText('1 de 40', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(orderedQuestions[0].stem)
  await expect(page.getByText('Sua resposta: ', { exact: false })).toBeVisible()
})

test('back to result returns to the same attempt', async ({ page }) => {
  await finishFromHome(page)
  await page.getByRole('button', { name: 'Revisar questões' }).click()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page.getByText('2 de 40', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Voltar ao resultado' }).click()

  await expect(page).toHaveURL(`/result/${ID}`)
  await expect(page.getByText('38,00 de 80,00', { exact: true })).toBeVisible()
})
