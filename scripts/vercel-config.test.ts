import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'

interface VercelConfig {
  rewrites: { source: string; destination: string }[]
  headers: { source: string; headers: { key: string; value: string }[] }[]
}

const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig

describe('vercel config', () => {
  beforeAll(() => {
    if (!existsSync('dist/sw.js')) execSync('npm run build', { stdio: 'ignore' })
  }, 120_000)

  it('rewrites client routes to index', () => {
    // Vercel serves built files first and applies rewrites only to paths that are not files,
    // so one catch-all rewrite sends every client route to the shell.
    expect(config.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }])
    const catchAll = new RegExp(`^${config.rewrites[0].source}$`)
    for (const route of ['/', '/result/abc', '/attempt/abc/grid', '/mistakes/xyz', '/settings']) {
      expect(catchAll.test(route)).toBe(true)
    }
    // the destination is the shell the build emits
    expect(existsSync(`dist${config.rewrites[0].destination}`)).toBe(true)
  })

  it('disables cache for service worker and manifest', () => {
    expect(config.headers).toEqual([
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      { source: '/manifest.webmanifest', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ])
    // the header sources point at files the build really emits
    for (const { source } of config.headers) {
      expect(existsSync(`dist${source}`)).toBe(true)
    }
  })
})
