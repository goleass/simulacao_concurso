import { readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { openHome, readAttempts } from './helpers'

const remainingSeconds = async (page: Page) => {
  const text = (await page.getByLabel('Tempo restante').textContent())!
  const [hours, minutes, seconds] = text.split(':').map(Number)
  return hours * 3600 + minutes * 60 + seconds
}

test('reload keeps attempt', async ({ page }) => {
  await openHome(page)
  await page.getByRole('button', { name: 'Simulado completo' }).click()

  for (const option of [0, 1, 2]) {
    await page.getByTestId('options').getByRole('button').nth(option).click()
    await page.getByRole('button', { name: 'Próxima' }).click()
  }
  await expect(page.getByText('4 de 40', { exact: true })).toBeVisible()
  const stem = await page.getByTestId('stem').textContent()
  const before = await remainingSeconds(page)
  const [attemptBefore] = await readAttempts(page)
  // options are shuffled, so the stored response is the original index of the tapped position
  const answered = attemptBefore.items.map((item) => item.response !== null)
  expect(answered).toEqual([true, true, true, ...Array<boolean>(37).fill(false)])

  await page.reload()

  await expect(page.getByText('4 de 40', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stem')).toHaveText(stem!)
  const after = await remainingSeconds(page)
  expect(Math.abs(before - after)).toBeLessThanOrEqual(2)
  const [attemptAfter] = await readAttempts(page)
  expect(attemptAfter.id).toBe(attemptBefore.id)
  expect(attemptAfter.items).toEqual(attemptBefore.items)
  expect(attemptAfter.current_index).toBe(3)
})

// A real waiting service worker: a second server serves the e2e build, and once the page is
// controlled it starts serving a byte-different `sw.js` that answers a version question.
const UPDATE_PORT = 4181
const DIST = 'dist-e2e'
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
}
const V2_WORKER = `
self.addEventListener('message', (event) => {
  if (event.data === 'version') event.source.postMessage('v2')
})
`

test.describe('new version prompt', () => {
  let server: Server
  let serveV2 = false
  test.use({ baseURL: `http://localhost:${UPDATE_PORT}` })

  test.beforeAll(async () => {
    server = createServer(async (request, response) => {
      const path = normalize(new URL(request.url!, 'http://x').pathname)
      let file = join(DIST, path)
      let body = await readFile(file).catch(() => null)
      if (body === null) {
        file = join(DIST, 'index.html')
        body = await readFile(file)
      }
      if (path === '/sw.js' && serveV2) body = Buffer.concat([body, Buffer.from(V2_WORKER)])
      response.writeHead(200, {
        'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      response.end(body)
    })
    await new Promise<void>((resolve) => server.listen(UPDATE_PORT, resolve))
  })

  test.afterAll(async () => {
    await new Promise((resolve) => server.close(resolve))
  })

  /** Controlled page at question 4 of a full exam, then a changed worker left waiting. */
  const waitForNewVersion = async (page: Page) => {
    serveV2 = false
    await openHome(page)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload()
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await page.getByRole('button', { name: 'Simulado completo' }).click()
    for (const option of [0, 1, 2]) {
      await page.getByTestId('options').getByRole('button').nth(option).click()
      await page.getByRole('button', { name: 'Próxima' }).click()
    }
    await expect(page.getByText('4 de 40', { exact: true })).toBeVisible()
    await page.evaluate(() => {
      ;(window as unknown as { loadMarker: boolean }).loadMarker = true
    })

    serveV2 = true
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())!.update()
    })
    await expect(page.getByRole('status')).toContainText('Nova versão disponível')
  }

  /** Asks the controlling worker for its version; v1 never answers. */
  const controllerVersion = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          navigator.serviceWorker.addEventListener('message', (event) => resolve(String(event.data)), {
            once: true,
          })
          navigator.serviceWorker.controller!.postMessage('version')
          setTimeout(() => resolve('no answer'), 1000)
        }),
    )

  test('waiting worker raises the prompt above the question navigation', async ({ page }) => {
    await waitForNewVersion(page)

    await expect(page.getByRole('button', { name: 'Atualizar' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Agora não' })).toBeVisible()
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    expect(await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())!.waiting)).toBe(true)
    const prompt = (await page.getByRole('status').boundingBox())!
    const navigation = (await page.getByRole('contentinfo').boundingBox())!
    expect(prompt.y + prompt.height).toBeLessThanOrEqual(navigation.y)
    await expect(page.getByRole('button', { name: 'Próxima' })).toBeInViewport({ ratio: 1 })
  })

  test('Atualizar activates the new worker and reloads into the same attempt', async ({ page }) => {
    await waitForNewVersion(page)
    const stem = await page.getByTestId('stem').textContent()
    const [attemptBefore] = await readAttempts(page)
    expect(await controllerVersion(page)).toBe('no answer')

    const reloaded = page.waitForEvent('load')
    await page.getByRole('button', { name: 'Atualizar' }).click()
    await reloaded

    expect(await page.evaluate(() => (window as unknown as { loadMarker?: boolean }).loadMarker)).toBeUndefined()
    await expect(page.getByText('4 de 40', { exact: true })).toBeVisible()
    await expect(page.getByTestId('stem')).toHaveText(stem!)
    await expect(page.getByRole('status')).toHaveCount(0)
    expect(await controllerVersion(page)).toBe('v2')
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.waiting)).toBeNull()
    const [attemptAfter] = await readAttempts(page)
    expect(attemptAfter.id).toBe(attemptBefore.id)
    expect(attemptAfter.items).toEqual(attemptBefore.items)
    expect(attemptAfter.current_index).toBe(3)
  })

  test('Agora não hides the prompt and keeps the old version running', async ({ page }) => {
    await waitForNewVersion(page)

    await page.getByRole('button', { name: 'Agora não' }).click()

    await expect(page.getByRole('status')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { loadMarker?: boolean }).loadMarker)).toBe(true)
    expect(await controllerVersion(page)).toBe('no answer')
    expect(await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())!.waiting)).toBe(true)
    await expect(page.getByText('4 de 40', { exact: true })).toBeVisible()
  })
})
