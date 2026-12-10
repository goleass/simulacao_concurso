import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/index.css', 'utf8')

/** The declarations of the first rule whose selector is exactly `selector`. */
const tokens = (selector: string): Record<string, string> => {
  const start = css.indexOf(`\n${selector} {`)
  if (start === -1) throw new Error(`No rule for ${selector}`)
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  )
}

type Rgb = [number, number, number]

const srgbEncode = (linear: number) => {
  const clamped = Math.min(1, Math.max(0, linear))
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055
}

const oklchToLinear = (l: number, c: number, hue: number): Rgb => {
  const a = c * Math.cos((hue * Math.PI) / 180)
  const b = c * Math.sin((hue * Math.PI) / 180)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
}

const hslToSrgb = (h: number, s: number, l: number): Rgb => {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0), f(8), f(4)]
}

const srgbToLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

/** Relative luminance of an `oklch(...)` or `hsl(...)` value. */
const luminance = (value: string): number => {
  const oklch = value.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/)
  const hsl = value.match(/^hsl\(\s*([\d.]+)\s*,?\s*([\d.]+)%\s*,?\s*([\d.]+)%\s*\)$/)
  let linear: Rgb
  if (oklch) {
    linear = oklchToLinear(Number(oklch[1]), Number(oklch[2]), Number(oklch[3]))
  } else if (hsl) {
    linear = hslToSrgb(Number(hsl[1]), Number(hsl[2]) / 100, Number(hsl[3]) / 100).map(srgbToLinear) as Rgb
  } else {
    throw new Error(`Unsupported colour: ${value}`)
  }
  // Round-trip through sRGB so out-of-gamut values clamp like a browser would.
  const [r, g, b] = linear.map((v) => srgbToLinear(srgbEncode(v)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (foreground: string, background: string): number => {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

const PAIRS: [string, string][] = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'muted'],
  ['muted-foreground', 'secondary'],
  ['muted-foreground', 'card'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  ['success', 'background'],
  ['success', 'card'],
  ['foreground', 'correct'],
  ['foreground', 'wrong'],
  ['card-foreground', 'correct'],
  ['card-foreground', 'wrong'],
  ['destructive-foreground', 'destructive'],
  ['accent-foreground', 'accent'],
  ['popover-foreground', 'popover'],
]

describe('palette', () => {
  it('contrast helper matches known WCAG values', () => {
    expect(contrast('oklch(1 0 0)', 'oklch(0 0 0)')).toBeCloseTo(21, 1)
    expect(contrast('hsl(0 0% 100%)', 'hsl(0 0% 0%)')).toBeCloseTo(21, 1)
    expect(contrast('oklch(1 0 0)', 'oklch(1 0 0)')).toBeCloseTo(1, 5)
    // #777777 on white is 4.48:1
    expect(contrast('hsl(0 0% 46.667%)', 'hsl(0 0% 100%)')).toBeCloseTo(4.48, 1)
  })

  it('every token pair reaches 4.5 contrast in both themes', () => {
    const palettes = { light: tokens(':root'), dark: tokens('.dark') }
    for (const [name, palette] of Object.entries(palettes)) {
      for (const [foreground, background] of PAIRS) {
        expect(palette[foreground], `${name} --${foreground}`).toBeDefined()
        expect(palette[background], `${name} --${background}`).toBeDefined()
        const ratio = contrast(palette[foreground], palette[background])
        expect(ratio, `${name}: ${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('screens and components use palette tokens, not light-only colours', () => {
    const files = ['src/components', 'src/screens'].flatMap((dir) =>
      (readdirSync(dir, { recursive: true }) as string[])
        .filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx') && !f.startsWith('ui/'))
        .map((f) => `${dir}/${f}`),
    )
    expect(files.length).toBeGreaterThan(10)
    // amber-500 is the decorative flag marker on the grid (a graphic, 3:1 rule), not text.
    const hardCoded = /\b(?:bg|text|border|ring)-(?:red|green|blue|yellow|orange|emerald|slate|gray|zinc|neutral|white|black)\b-?\d*/
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(hardCoded)
    }
  })
})
