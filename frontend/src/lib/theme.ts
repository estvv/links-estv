import { useEffect } from 'react'

function hexToHSL(hex: string): { h: number; s: number; l: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return null

  let r = parseInt(result[1], 16) / 255
  let g = parseInt(result[2], 16) / 255
  let b = parseInt(result[3], 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 }
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100
  l /= 100
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

export function generateColorPalette(hex: string) {
  const hsl = hexToHSL(hex)
  if (!hsl) return null

  const baseS = hsl.s
  const baseL = hsl.l

  return {
    50: hslToHex(hsl.h, Math.max(baseS - 30, 10), 97),
    100: hslToHex(hsl.h, Math.max(baseS - 25, 12), 94),
    200: hslToHex(hsl.h, Math.max(baseS - 20, 15), 90),
    300: hslToHex(hsl.h, Math.max(baseS - 15, 18), 82),
    400: hslToHex(hsl.h, baseS, Math.min(baseL + 8, 68)),
    500: hslToHex(hsl.h, baseS, Math.min(baseL + 4, 58)),
    600: hex,
    700: hslToHex(hsl.h, Math.min(baseS + 5, 100), Math.max(baseL - 4, 42)),
    800: hslToHex(hsl.h, Math.min(baseS + 10, 100), Math.max(baseL - 8, 32)),
    900: hslToHex(hsl.h, Math.min(baseS + 15, 100), Math.max(baseL - 12, 22)),
    950: hslToHex(hsl.h, Math.min(baseS + 20, 100), Math.max(baseL - 16, 12)),
  }
}

export const PRESET_COLORS = [
  { name: 'Slate', hex: '#64748b' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Purple', hex: '#9333ea' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Orange', hex: '#ea580c' },
  { name: 'Amber', hex: '#d97706' },
  { name: 'Green', hex: '#16a34a' },
  { name: 'Teal', hex: '#0891b2' },
]

const DEFAULT_COLOR = '#64748b'

export const DEFAULT_PALETTE = generateColorPalette(DEFAULT_COLOR)!

export function useThemeColor(accentColor: string = DEFAULT_COLOR) {
  useEffect(() => {
    const palette = generateColorPalette(accentColor)
    if (palette) {
      const root = document.documentElement
      Object.entries(palette).forEach(([shade, color]) => {
        root.style.setProperty(`--color-primary-${shade}`, color)
      })
    }
  }, [accentColor])
}

export function setThemeColor(hex: string) {
  const palette = generateColorPalette(hex)
  if (palette) {
    const root = document.documentElement
    Object.entries(palette).forEach(([shade, color]) => {
      root.style.setProperty(`--color-primary-${shade}`, color)
    })
  }
}

export function resetThemeColor() {
  const root = document.documentElement
  Object.entries(DEFAULT_PALETTE).forEach(([shade, color]) => {
    root.style.setProperty(`--color-primary-${shade}`, color)
  })
}

export function getThemeStyle(hex: string): React.CSSProperties {
  const palette = generateColorPalette(hex)
  if (!palette) return {}
  const style: Record<string, string> = {}
  Object.entries(palette).forEach(([shade, color]) => {
    style[`--color-primary-${shade}`] = color
  })
  return style as React.CSSProperties
}