import { describe, expect, it } from 'vitest'
import { buildPaletteFamily, HARMONIES } from './paletteRules'

describe('HARMONIES', () => {
  it('has five harmony families', () => {
    expect(HARMONIES.map((harmony) => harmony.id)).toEqual([
      'monochromatic',
      'analogous',
      'complementary',
      'split-complementary',
      'triadic',
    ])
    for (const harmony of HARMONIES) {
      expect(harmony.hueOffsets).toHaveLength(5)
      expect(harmony.lightnessOffsets).toHaveLength(5)
    }
  })
})

describe('buildPaletteFamily', () => {
  it('keeps the base colour in the monochromatic centre', () => {
    const family = buildPaletteFamily(HARMONIES[0], { h: 0, s: 100, l: 50 }, 'logo')
    expect(family.swatches[2].codes.hex).toBe('#FF0000')
  })

  it('produces five valid swatches per family', () => {
    for (const harmony of HARMONIES) {
      for (const useCase of ['logo', 'website', 'print'] as const) {
        const family = buildPaletteFamily(harmony, { h: 244, s: 75, l: 59 }, useCase)
        expect(family.swatches).toHaveLength(5)
        for (const swatch of family.swatches) {
          expect(swatch.codes.hex).toMatch(/^#[0-9A-F]{6}$/)
        }
      }
    }
  })

  it('produces a lightness ramp for neutrals', () => {
    const family = buildPaletteFamily(HARMONIES[1], { h: 0, s: 0, l: 50 }, 'website')
    const hexes = family.swatches.map((swatch) => swatch.codes.hex)
    expect(new Set(hexes).size).toBe(5)
    for (const swatch of family.swatches) {
      const { r, g, b } = swatch.color
      expect(r).toBe(g)
      expect(g).toBe(b)
      expect(Number.isNaN(r)).toBe(false)
    }
  })

  it('picks a readable foreground', () => {
    const family = buildPaletteFamily(HARMONIES[1], { h: 0, s: 0, l: 50 }, 'website')
    expect(family.swatches[0].foreground).toBe('#111111')
    expect(family.swatches[4].foreground).toBe('#FFFFFF')
  })

  it('changes output per use case', () => {
    const base = { h: 244, s: 75, l: 59 }
    const logo = buildPaletteFamily(HARMONIES[0], base, 'logo').swatches.map((s) => s.name)
    const website = buildPaletteFamily(HARMONIES[0], base, 'website').swatches.map((s) => s.name)
    const print = buildPaletteFamily(HARMONIES[0], base, 'print')

    expect(logo).toEqual(['Primary', 'Secondary', 'Accent', 'Neutral light', 'Neutral dark'])
    expect(website).toEqual(['Base', 'Accent', 'Tint', 'Soft', 'Deep'])
    expect(print.swatches.map((s) => s.name)).toEqual(['Ink 1', 'Ink 2', 'Ink 3', 'Ink 4', 'Ink 5'])
    expect(print.swatches.every((s) => s.note?.includes('CMYK reference only'))).toBe(true)
  })
})
