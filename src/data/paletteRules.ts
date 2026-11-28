import {
  formatColorCodes,
  hslToRgb,
  readableForeground,
  rgbToHsl,
  withHue,
  withLightness,
  type ColorCodes,
  type HSL,
  type RGB,
} from '../lib/color'

export type UseCase = 'logo' | 'website' | 'print'

export type Swatch = {
  name: string
  color: RGB
  codes: ColorCodes
  foreground: string
  note?: string
}

export type PaletteFamily = {
  id: string
  name: string
  description: string
  swatches: Swatch[]
}

export type HarmonyRule = {
  id: string
  name: string
  description: string
  hueOffsets: number[]
  lightnessOffsets: number[]
}

export const HARMONIES: HarmonyRule[] = [
  {
    id: 'monochromatic',
    name: 'Monochromatic',
    description: 'One hue, five depths. Quiet and dependable.',
    hueOffsets: [0, 0, 0, 0, 0],
    lightnessOffsets: [-30, -15, 0, 15, 30],
  },
  {
    id: 'analogous',
    name: 'Analogous',
    description: 'Neighbouring hues that sit naturally together.',
    hueOffsets: [-30, -15, 0, 15, 30],
    lightnessOffsets: [-10, -5, 0, 5, 10],
  },
  {
    id: 'complementary',
    name: 'Complementary',
    description: 'A confident contrast for accents and CTAs.',
    hueOffsets: [0, 0, 0, 180, 180],
    lightnessOffsets: [-20, 0, 20, -10, 10],
  },
  {
    id: 'split-complementary',
    name: 'Split complementary',
    description: 'Contrast with a softer edge.',
    hueOffsets: [0, 0, 150, 210, 0],
    lightnessOffsets: [-15, 0, -10, 10, 25],
  },
  {
    id: 'triadic',
    name: 'Triadic',
    description: 'Three even steps around the colour wheel.',
    hueOffsets: [0, 120, 240, 0, 120],
    lightnessOffsets: [-15, -5, 0, 15, 20],
  },
]

const SWATCH_NAMES: Record<UseCase, string[]> = {
  logo: ['Primary', 'Secondary', 'Accent', 'Neutral light', 'Neutral dark'],
  website: ['Base', 'Accent', 'Tint', 'Soft', 'Deep'],
  print: ['Ink 1', 'Ink 2', 'Ink 3', 'Ink 4', 'Ink 5'],
}

const NEUTRAL_LIGHTNESS = [88, 70, 52, 34, 16]
const PRINT_NOTE = 'CMYK reference only - use the original brand code for final print'

function colorForIndex(harmony: HarmonyRule, base: HSL, index: number): RGB {
  if (base.s < 8) {
    return hslToRgb({ h: 0, s: 0, l: NEUTRAL_LIGHTNESS[index] })
  }
  const shifted = rgbToHsl(withHue(base, harmony.hueOffsets[index]))
  return withLightness(shifted, harmony.lightnessOffsets[index])
}

export function buildPaletteFamily(harmony: HarmonyRule, base: HSL, useCase: UseCase): PaletteFamily {
  const names = SWATCH_NAMES[useCase]

  return {
    id: harmony.id,
    name: harmony.name,
    description: harmony.description,
    swatches: harmony.hueOffsets.map((_, index) => {
      const color = colorForIndex(harmony, base, index)
      return {
        name: names[index],
        color,
        codes: formatColorCodes(color),
        foreground: readableForeground(color),
        ...(useCase === 'print' ? { note: PRINT_NOTE } : {}),
      }
    }),
  }
}
