export type RGB = { r: number; g: number; b: number }
export type HSL = { h: number; s: number; l: number }
export type CMYK = { c: number; m: number; y: number; k: number }
export type ColorCodes = { hex: string; rgb: string; hsl: string; cmyk: string }
export type ParsedColor = { rgb: RGB; hsl: HSL }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const round = (value: number) => Math.round(value)

export function parseColorCode(input: string): ParsedColor | null {
  const value = input.trim()
  let rgb: RGB | null = null

  const hexMatch = /^#(?:([0-9a-f]{3})|([0-9a-f]{6}))$/i.exec(value)
  if (hexMatch) {
    let digits = hexMatch[1] ?? hexMatch[2]
    if (!digits) return null
    if (digits.length === 3) {
      digits = digits
        .split('')
        .map((digit) => digit + digit)
        .join('')
    }
    rgb = {
      r: parseInt(digits.slice(0, 2), 16),
      g: parseInt(digits.slice(2, 4), 16),
      b: parseInt(digits.slice(4, 6), 16),
    }
  } else {
    const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(value)
    if (rgbMatch) {
      const channels = [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])]
      if (channels.every((channel) => channel >= 0 && channel <= 255)) {
        rgb = { r: channels[0], g: channels[1], b: channels[2] }
      }
    } else {
      const hslMatch = /^hsla?\(\s*(\d{1,3})\s*,\s*(\d{1,3})%?\s*,\s*(\d{1,3})%?\s*\)$/i.exec(value)
      if (hslMatch) {
        const h = Number(hslMatch[1])
        const s = Number(hslMatch[2])
        const l = Number(hslMatch[3])
        if (h <= 360 && s <= 100 && l <= 100) {
          rgb = hslToRgb({ h, s, l })
        }
      }
    }
  }

  if (!rgb) return null
  return { rgb, hsl: rgbToHsl(rgb) }
}

export function rgbToHex(rgb: RGB): string {
  const part = (channel: number) => clamp(round(channel), 0, 255).toString(16).padStart(2, '0').toUpperCase()
  return `#${part(rgb.r)}${part(rgb.g)}${part(rgb.b)}`
}

export function rgbToHsl(rgb: RGB): HSL {
  const r = rgb.r / 255
  const g = rgb.g / 255
  const b = rgb.b / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const l = (max + min) / 2

  let h = 0
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6
    else if (max === g) h = (b - r) / delta + 2
    else h = (r - g) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }

  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))
  return { h: round(h), s: round(s * 100), l: round(l * 100) }
}

export function hslToRgb(hsl: HSL): RGB {
  const h = ((hsl.h % 360) + 360) % 360
  const s = clamp(hsl.s, 0, 100) / 100
  const l = clamp(hsl.l, 0, 100) / 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2

  let channels: [number, number, number]
  if (h < 60) channels = [c, x, 0]
  else if (h < 120) channels = [x, c, 0]
  else if (h < 180) channels = [0, c, x]
  else if (h < 240) channels = [0, x, c]
  else if (h < 300) channels = [x, 0, c]
  else channels = [c, 0, x]

  return {
    r: round((channels[0] + m) * 255),
    g: round((channels[1] + m) * 255),
    b: round((channels[2] + m) * 255),
  }
}

export function rgbToCmyk(rgb: RGB): CMYK {
  const r = rgb.r / 255
  const g = rgb.g / 255
  const b = rgb.b / 255
  const k = 1 - Math.max(r, g, b)

  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 }

  return {
    c: round(((1 - r - k) / (1 - k)) * 100),
    m: round(((1 - g - k) / (1 - k)) * 100),
    y: round(((1 - b - k) / (1 - k)) * 100),
    k: round(k * 100),
  }
}

export function formatColorCodes(rgb: RGB): ColorCodes {
  const hsl = rgbToHsl(rgb)
  const cmyk = rgbToCmyk(rgb)
  return {
    hex: rgbToHex(rgb),
    rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    cmyk: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
  }
}

function relativeLuminance(rgb: RGB): number {
  const channel = (value: number) => {
    const normalized = value / 255
    return normalized <= 0.03928
      ? normalized / 12.92
      : Math.pow((normalized + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
}

export function contrastRatio(a: RGB, b: RGB): number {
  const first = relativeLuminance(a)
  const second = relativeLuminance(b)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}

export function readableForeground(background: RGB): string {
  const white: RGB = { r: 255, g: 255, b: 255 }
  const dark: RGB = { r: 17, g: 17, b: 17 }
  return contrastRatio(background, white) >= contrastRatio(background, dark) ? '#FFFFFF' : '#111111'
}

export function withHue(hsl: HSL, deltaDegrees: number): RGB {
  return hslToRgb({ ...hsl, h: ((hsl.h + deltaDegrees) % 360 + 360) % 360 })
}

export function withLightness(hsl: HSL, deltaPercent: number): RGB {
  return hslToRgb({
    ...hsl,
    s: clamp(hsl.s, 0, 100),
    l: clamp(hsl.l + deltaPercent, 4, 96),
  })
}
