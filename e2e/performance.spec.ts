import { expect, test } from '@playwright/test'
import { bank, openHome, putAttempt, readAttempts, seedAttempt, trackErrors } from './helpers'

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

test('STD-33 the chart plots one point per full exam in finished order', async ({ page }) => {
  const errors = trackErrors(page)
  await openHome(page)
  const full = (id: string, finished_at: number, total: number) =>
    seedAttempt(
      0,
      { id, mode: 'full', started_at: finished_at - 1000, finished_at, result: { total } },
      {},
    )
  // stored newest first: the plotted order must come from finished_at, not from storage
  await putAttempt(page, full('late', new Date(2026, 11, 8, 12).getTime(), 55.25))
  await putAttempt(page, full('early', new Date(2026, 11, 2, 12).getTime(), 42.5))
  await page.getByRole('link', { name: 'Desempenho' }).click()
  await expect(page).toHaveURL('/performance')

  const grades = page.getByRole('list', { name: 'Notas dos simulados completos' })
  await expect(grades.getByRole('listitem')).toHaveText([
    '02/12/2026: 42,50 de 80 pontos',
    '08/12/2026: 55,25 de 80 pontos',
  ])
  const dots = page.locator('.recharts-line-dot')
  await expect(dots).toHaveCount(2)
  const [first, second] = await dots.evaluateAll((nodes) =>
    nodes.map((n) => ({ x: Number(n.getAttribute('cx')), y: Number(n.getAttribute('cy')) })),
  )
  // later exam: further right and higher (smaller y), the earlier one is the lower score
  expect(second.x).toBeGreaterThan(first.x)
  expect(second.y).toBeLessThan(first.y)
  await expect(page.locator('.recharts-line-curve')).toHaveCount(1)
  expect(errors).toEqual([])
})
