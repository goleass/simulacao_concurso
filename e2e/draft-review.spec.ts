import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { openHome, trackErrors } from './helpers'

const options = (page: import('@playwright/test').Page) =>
  page.getByTestId('options').getByRole('button')

const today = () => {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const openReview = async (page: import('@playwright/test').Page) => {
  await openHome(page)
  await page.getByRole('link', { name: 'Revisão de rascunhos' }).click()
  await expect(page).toHaveURL('/review')
  await expect(page.getByRole('heading', { name: 'Revisão de rascunhos' })).toBeVisible()
}

test('STD-13 shows a draft with options in file order and the passage of a later draft', async ({
  page,
}) => {
  const errors = trackErrors(page)
  await openReview(page)

  await expect(page.getByText('4 rascunhos pendentes', { exact: true })).toBeVisible()
  await expect(page.getByText('0 decisões salvas', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Exportar decisões' })).toBeDisabled()
  await expect(page.getByText('Língua Portuguesa', { exact: true })).toBeVisible()
  await expect(page.getByText('Sintaxe', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(
    'Questão de teste e2e-draft-1: qual é a alternativa correta?',
  )
  await expect(options(page)).toHaveText([
    'AAlternativa A da questão e2e-draft-1',
    'BAlternativa B da questão e2e-draft-1Correta',
    'CAlternativa C da questão e2e-draft-1',
    'DAlternativa D da questão e2e-draft-1',
  ])
  await expect(options(page).nth(1)).toHaveAttribute('data-status', 'correct')
  await expect(page.getByText('Material de teste', { exact: true })).toBeVisible()
  await expect(page.getByText('Questão inédita (gerada por IA)', { exact: true })).toBeVisible()
  await expect(page.getByText('Texto de teste', { exact: true })).toHaveCount(0)

  await page.getByRole('button', { name: 'Aprovar' }).click()
  await expect(page.getByText('3 rascunhos pendentes', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Aprovar' }).click()

  await expect(page.getByText('2 rascunhos pendentes', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(
    'Questão de teste e2e-draft-3: qual é a alternativa correta?',
  )
  await expect(page.getByText('Texto de teste', { exact: true })).toBeVisible()
  await expect(page.getByText(/Este é o texto de apoio/)).toBeVisible()
  await expect(options(page).nth(2)).toHaveAttribute('data-status', 'correct')
  await expect(page.getByRole('img', { name: 'Imagem da questão' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Aprovar' }).click()
  await expect(page.getByText('1 rascunho pendente', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(
    'Questão de teste e2e-draft-4: qual é a alternativa correta?',
  )
  const image = page.getByRole('img', { name: 'Imagem da questão' })
  await expect(image).toBeVisible()
  await expect(image).toHaveAttribute('src', '/favicon.svg')
  expect(errors).toEqual([])
})

test('STD-21 export downloads the decisions as reviews-YYYY-MM-DD.json', async ({ page }) => {
  const errors = trackErrors(page)
  await openReview(page)
  await page.getByRole('button', { name: 'Aprovar' }).click()
  await expect(page.getByText('3 rascunhos pendentes', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Tem problema' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Confirmar' })).toBeDisabled()
  await dialog.getByRole('textbox', { name: 'Comentário' }).fill('Gabarito errado')
  await dialog.getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByText('2 rascunhos pendentes', { exact: true })).toBeVisible()
  await expect(page.getByText('2 decisões salvas', { exact: true })).toBeVisible()

  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar decisões' }).click()
  const download = await downloading

  expect(download.suggestedFilename()).toBe(`reviews-${today()}.json`)
  const file = JSON.parse(readFileSync((await download.path())!, 'utf8')) as {
    exported_at: string
    reviews: unknown[]
  }
  expect(Object.keys(file).sort()).toEqual(['exported_at', 'reviews'])
  expect(new Date(file.exported_at).toISOString()).toBe(file.exported_at)
  expect(file.reviews).toEqual([
    { question_id: 'e2e-draft-1', decision: 'approve', comment: '', date: today() },
    { question_id: 'e2e-draft-2', decision: 'problem', comment: 'Gabarito errado', date: today() },
  ])
  expect(errors).toEqual([])
})

test('STD-42 a draft decided in this session is not shown again, even when STD-39 makes it pending', async ({
  page,
}) => {
  const errors = trackErrors(page)
  // Every fixture draft has updated_at 2026-12-09, so a same-day problem review makes it pending again.
  await page.clock.setFixedTime(new Date(2026, 11, 9, 12, 0, 0))
  await openReview(page)
  const stem = page.getByTestId('stem')
  await expect(stem).toHaveText('Questão de teste e2e-draft-1: qual é a alternativa correta?')

  await page.getByRole('button', { name: 'Tem problema' }).click()
  await page.getByRole('dialog').getByRole('textbox', { name: 'Comentário' }).fill('Gabarito errado')
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar' }).click()

  await expect(page.getByText('1 decisão salva', { exact: true })).toBeVisible()
  await expect(page.getByText('4 rascunhos pendentes', { exact: true })).toBeVisible()
  await expect(stem).toHaveText('Questão de teste e2e-draft-2: qual é a alternativa correta?')

  await page.getByRole('button', { name: 'Aprovar' }).click()
  await expect(stem).toHaveText('Questão de teste e2e-draft-3: qual é a alternativa correta?')

  await page.reload()
  await expect(page.getByText('3 rascunhos pendentes', { exact: true })).toBeVisible()
  await expect(stem).toHaveText('Questão de teste e2e-draft-1: qual é a alternativa correta?')
  expect(errors).toEqual([])
})
