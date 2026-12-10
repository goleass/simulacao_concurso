import { expect, test } from '@playwright/test'
import {
  PROFILE_NAME,
  openHome,
  orderedQuestions,
  readAttempts,
  seedAndOpenHome,
  seedAttempt,
  trackErrors,
  updateSettings,
} from './helpers'

test('fresh home shows profile modes and empty states', async ({ page }) => {
  const errors = trackErrors(page)
  await openHome(page)

  await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
  for (const name of ['Simulado completo', 'Mini-simulado', 'Treino', 'Refazer erros']) {
    await expect(page.getByRole('button', { name })).toBeVisible()
  }
  for (const name of ['Desempenho', 'Revisão de rascunhos']) {
    await expect(page.getByRole('link', { name })).toBeVisible()
  }
  await expect(page.getByText('Nenhum simulado completo ainda', { exact: true })).toBeVisible()
  await expect(page.getByText('Sem dados ainda', { exact: true })).toBeVisible()
  await expect(page.getByText('Continuar simulado')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('continuar card shows mode and answered count', async ({ page }) => {
  const started = 1_800_000_000_000
  await page.clock.install({ time: started })
  await page.clock.pauseAt(started + 1000)
  const responses = Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => [i, { response: 0 }]),
  )
  await seedAndOpenHome(
    page,
    seedAttempt(40, { mode: 'full', started_at: started, remaining_s: 12600 }, responses),
  )

  const card = page.getByRole('region', { name: 'Continuar simulado' })
  await expect(card).toBeVisible()
  await expect(card.getByText('Simulado completo', { exact: true })).toBeVisible()
  await expect(card.getByText('12 de 40 respondidas', { exact: true })).toBeVisible()
  await expect(card.getByText('Tempo restante: 3:29:59', { exact: true })).toBeVisible()
})

test('continuar opens saved question', async ({ page }) => {
  await seedAndOpenHome(page, seedAttempt(10, { current_index: 4 }))

  await page.getByRole('link', { name: 'Continuar simulado' }).click()

  await expect(page).toHaveURL('/attempt/seeded-attempt')
  await expect(page.getByText('5 de 10', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(orderedQuestions[4].stem)
})

test('placeholders read Em breve', async ({ page }) => {
  await openHome(page)
  const targets = [
    { role: 'button', name: 'Treino', path: '/em-breve/practice' },
    { role: 'button', name: 'Refazer erros', path: '/em-breve/mistakes' },
    { role: 'link', name: 'Desempenho', path: '/em-breve/performance' },
    { role: 'link', name: 'Revisão de rascunhos', path: '/em-breve/draft-review' },
  ] as const
  for (const { role, name, path } of targets) {
    await page.getByRole(role, { name }).click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { name: 'Em breve' })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('heading', { name: PROFILE_NAME })).toBeVisible()
  }
})

test('shortage notice lists warnings before question 1', async ({ page }) => {
  await openHome(page)
  // only one fixture question is official, so every subject falls short
  await updateSettings(page, { official_only: true })

  await page.getByRole('button', { name: 'Simulado completo' }).click()

  const warnings = [
    'Faltam 5 questões de Língua Portuguesa',
    'Faltam 5 questões de Legislação Municipal',
    'Faltam 10 questões de Legislação Específica',
    'Faltam 5 questões de Informática',
    'Faltam 5 questões de Raciocínio Lógico',
    'Faltam 9 questões de Conhecimentos Específicos',
  ]
  await expect(page.getByRole('listitem')).toHaveText(warnings)
  const [attempt] = await readAttempts(page)
  await expect(page).toHaveURL(`/attempt/${attempt.id}`)
  expect(attempt.warnings).toEqual(warnings)
  expect(attempt.items).toHaveLength(1)
  await expect(page.getByText('1 de 1', { exact: true })).toHaveCount(0)

  await page.getByRole('button', { name: 'Começar' }).click()

  await expect(page.getByText('1 de 1', { exact: true })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

test('shortage notice survives reload and leaves once a question is answered', async ({
  page,
}) => {
  await openHome(page)
  await updateSettings(page, { official_only: true })
  await page.getByRole('button', { name: 'Mini-simulado' }).click()
  await page.getByRole('button', { name: '10 questões' }).click()
  await expect(page.getByRole('button', { name: 'Começar' })).toBeVisible()

  const [attempt] = await readAttempts(page)
  expect(attempt.mode).toBe('mini')
  expect(attempt.warnings.length).toBeGreaterThan(0)
  await expect(page.getByRole('listitem')).toHaveText(attempt.warnings)

  await page.reload()
  await expect(page.getByRole('listitem')).toHaveText(attempt.warnings)

  await page.goto('/')
  await page.getByRole('link', { name: 'Continuar simulado' }).click()
  await expect(page.getByRole('listitem')).toHaveText(attempt.warnings)

  await page.getByRole('button', { name: 'Começar' }).click()
  const firstOption = page.getByTestId('options').getByRole('button').first()
  await firstOption.click()
  await expect(firstOption).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByText(`1 de ${attempt.items.length}`, { exact: true })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

test('cancel keeps the in-progress attempt', async ({ page }) => {
  await seedAndOpenHome(page, seedAttempt(10, {}, { 0: { response: 0 }, 1: { response: 0 } }))

  await page.getByRole('button', { name: 'Simulado completo' }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(
    dialog.getByText('Você tem um simulado em andamento. Começar outro vai descartá-lo.'),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancelar' }).click()

  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL('/')
  await expect(page.getByText('2 de 10 respondidas', { exact: true })).toBeVisible()
  const attempts = await readAttempts(page)
  expect(attempts.map((a) => [a.id, a.mode, a.finished_at])).toEqual([
    ['seeded-attempt', 'mini', null],
  ])
})

test('discard and start replaces in-progress attempt', async ({ page }) => {
  await seedAndOpenHome(page, seedAttempt(10))

  await page.getByRole('button', { name: 'Simulado completo' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Descartar e começar' })
    .click()

  await expect(page).toHaveURL(/\/attempt\/(?!seeded-attempt$).+/)
  await expect(page.getByText('1 de 40', { exact: true })).toBeVisible()
  const attempts = await readAttempts(page)
  expect(attempts).toHaveLength(1)
  expect(attempts[0].id).not.toBe('seeded-attempt')
  expect(attempts[0].mode).toBe('full')
  expect(attempts[0].items).toHaveLength(40)
})

test('mini size dialog starts a 10 question mini', async ({ page }) => {
  await openHome(page)

  await page.getByRole('button', { name: 'Mini-simulado' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Quantas questões?')).toBeVisible()
  await expect(dialog.getByRole('button', { name: '20 questões' })).toBeVisible()
  await dialog.getByRole('button', { name: '10 questões' }).click()

  await expect(page).toHaveURL(/\/attempt\/.+/)
  await expect(page.getByText('1 de 10', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Tempo restante')).toHaveCount(0)
  const attempts = await readAttempts(page)
  expect(attempts).toHaveLength(1)
  expect(attempts[0].mode).toBe('mini')
  expect(attempts[0].items).toHaveLength(10)
})

test('opening the app after expiry finishes the attempt and opens result', async ({ page }) => {
  const started = 1_800_000_000_000
  await page.clock.install({ time: started })
  await seedAndOpenHome(
    page,
    seedAttempt(40, { mode: 'full', started_at: started, remaining_s: 12600 }),
  )
  await page.clock.setSystemTime(started + 211 * 60 * 1000)

  await page.goto('/')

  await expect(page).toHaveURL('/result/seeded-attempt')
  const [attempt] = await readAttempts(page)
  expect(attempt.finished_at).not.toBeNull()
  expect(attempt.remaining_s).toBe(0)
  expect(attempt.result).not.toBeNull()
})

test('both modes ask to discard with both buttons when an attempt is open', async ({ page }) => {
  await seedAndOpenHome(page, seedAttempt(10))

  for (const mode of ['Simulado completo', 'Mini-simulado']) {
    await page.getByRole('button', { name: mode }).click()
    const dialog = page.getByRole('alertdialog')
    await expect(
      dialog.getByText('Você tem um simulado em andamento. Começar outro vai descartá-lo.'),
    ).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Descartar e começar' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(dialog).toHaveCount(0)
  }
})
