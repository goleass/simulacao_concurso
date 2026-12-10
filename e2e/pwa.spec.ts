import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { bank } from './helpers'

interface Manifest {
  lang: string
  name: string
  short_name: string
  display: string
  start_url: string
  icons: { src: string; sizes: string; type: string; purpose?: string }[]
}

test('manifest has pt-BR install fields', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest')
  expect(response.status()).toBe(200)
  const manifest = (await response.json()) as Manifest

  expect(manifest.lang).toBe('pt-BR')
  expect(manifest.name).toBe('Simulados Nutri')
  expect(manifest.short_name).toBe('Simulados')
  expect(manifest.display).toBe('standalone')
  expect(manifest.start_url).toBe('/')
  expect(manifest.icons).toEqual([
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ])
  for (const icon of manifest.icons) {
    const file = await request.get(`/${icon.src}`)
    expect(file.status()).toBe(200)
    expect(file.headers()['content-type']).toBe('image/png')
  }
})

test('service worker precaches shell data and images', async ({ request }) => {
  const worker = await (await request.get('/sw.js')).text()
  const precached = [...worker.matchAll(/\{\s*url:\s*"([^"]+)"/g)].map((m) => m[1])

  // app shell
  expect(precached).toContain('index.html')
  expect(precached.filter((url) => /^assets\/index-[\w-]+\.css$/.test(url))).toHaveLength(1)
  expect(precached).toContain('icons/icon-192.png')
  expect(precached).toContain('icons/icon-512.png')
  expect(precached).toContain('icons/icon-maskable-512.png')
  expect(worker).toContain('createHandlerBoundToURL("/index.html")')

  // question images: the fixture bank's image question points at /favicon.svg
  const read = (file: string) =>
    JSON.parse(readFileSync(`e2e/fixtures/data/questions/${file}`, 'utf8')) as { image: string | null }[]
  const images = [...read('bank.json'), ...read('drafts.json')].flatMap((q) => (q.image ? [q.image] : []))
  expect(images).toEqual(['/favicon.svg'])
  expect(precached).toContain('favicon.svg')

  // bundled data: every bank question id is inside a precached JS chunk
  const scripts = precached.filter((url) => url.endsWith('.js') && url.startsWith('assets/'))
  expect(scripts.length).toBeGreaterThan(0)
  let code = ''
  for (const url of scripts) code += await (await request.get(`/${url}`)).text()
  for (const question of bank) expect(code).toContain(question.id)
  expect(code).toContain('montenegro-2026-nutritionist')

  // bundled passages and topics are inside the precached chunks too
  const passages = JSON.parse(readFileSync('e2e/fixtures/data/passages/bank.json', 'utf8')) as { id: string }[]
  expect(passages.length).toBeGreaterThan(0)
  for (const passage of passages) expect(code).toContain(passage.id)
  const topics = JSON.parse(readFileSync('data/topics.json', 'utf8')) as { subject: string; topic: string; name: string }[]
  expect(topics.length).toBeGreaterThan(0)
  for (const topic of topics) {
    expect(code, `topic ${topic.topic}`).toContain(topic.topic)
    expect(code, `topic name ${topic.name}`).toContain(topic.name)
  }
})

test('install metas present', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  await expect(page).toHaveTitle('Simulados Nutri')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#16a34a')
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
  const touchIcon = page.locator('link[rel="apple-touch-icon"]')
  await expect(touchIcon).toHaveAttribute('href', '/icons/icon-192.png')
  expect((await request.get('/icons/icon-192.png')).status()).toBe(200)
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest')
})
