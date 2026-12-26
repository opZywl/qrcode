export interface Rgb {
  r: number
  g: number
  b: number
}

export type ColorIssue = "invisible" | "lowContrast" | "inverted"

const HEX_RE = /^#?([0-9a-f]{6})$/i
const SHORT_HEX_RE = /^#?([0-9a-f]{3})$/i

export function normalizeHex(raw: string): string | null {
  const value = raw.trim()
  const full = HEX_RE.exec(value)
  if (full) {
    return `#${full[1].toLowerCase()}`
  }
  const short = SHORT_HEX_RE.exec(value)
  return short ? `#${[...short[1].toLowerCase()].map((char) => char + char).join("")}` : null
}

export function sameColor(a: string, b: string): boolean {
  return (normalizeHex(a) ?? a) === (normalizeHex(b) ?? b)
}

export function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt((normalizeHex(hex) ?? "#000000").slice(1), 16)
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 }
}

export function luma({ r, g, b }: Rgb): number {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

function relativeLuminance({ r, g, b }: Rgb): number {
  const channel = (value: number) => {
    const share = value / 255
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(hexToRgb(a))
  const second = relativeLuminance(hexToRgb(b))
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

export function colorIssue(dark: string, light: string): ColorIssue | null {
  const ratio = contrastRatio(dark, light)
  if (ratio < 1.25) {
    return "invisible"
  }
  if (ratio < 3) {
    return "lowContrast"
  }
  return luma(hexToRgb(dark)) > luma(hexToRgb(light)) ? "inverted" : null
}

export interface PhotoTone {
  darkest: number
  lightest: number
}

const READABLE_SHARE = 0.6

export function photoVeil(dark: string, light: string, tone: PhotoTone): number {
  const from = luma(hexToRgb(dark))
  const to = luma(hexToRgb(light))
  const target = from + (to - from) * READABLE_SHARE
  const worst = to >= from ? tone.darkest : tone.lightest
  const enough = to >= from ? worst >= target : worst <= target
  if (enough || to === worst) {
    return 0
  }
  return Math.round(Math.min(0.9, Math.max(0, (target - worst) / (to - worst))) * 100) / 100
}
