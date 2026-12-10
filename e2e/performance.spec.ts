import { expect, test } from '@playwright/test'
import { bank, openHome, readAttempts, trackErrors } from './helpers'

test('STD-30 practice answers show the subject percent on Desempenho', async ({ page }) => {
  const errors = trackErrors(page)
  await openHome(page)
  await page.getByRole('button', { name: 'Treino' }).click()
  await page.getByRole('radio', { name: 'Informática' }).click()
  await page.getByRole('button', { name: 'Começar' }).click()
  await expect(page.getByText('1 de 5', { exact: true })).toBeVisible()

  const options = page.getByTestId('options').getByRole('button')
  const answer = async (index: number, correct: boolean) => {
    const [attempt] = await readAttempts(page)
    const item = attempt.items[index]
    const question = bank.find((q) => q.id === item.question_id)!
    const original = correct ? question.answer : (question.answer + 1) % 4
    await options.nth(item.option_order.indexOf(original)).click()
  }
  await answer(0, false)
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page.getByText('2 de 5', { exact: true })).toBeVisible()
  await answer(1, true)
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByText('2 respondidas, 1 acerto', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Início' }).click()
  await page.getByRole('link', { name: 'Desempenho' }).click()

  await expect(page).toHaveURL('/performance')
  const subjects = page.getByRole('list', { name: 'Desempenho por matéria' })
  await expect(subjects.getByRole('listitem').filter({ hasText: 'Informática' })).toHaveText(
    'Informática50%2 respostas',
  )
  await expect(subjects.getByRole('listitem').filter({ hasText: 'Língua Portuguesa' })).toHaveText(
    'Língua Portuguesasem dados',
  )
  expect(errors).toEqual([])
})
