import { describe, expect, it } from 'vitest'
import {
  contrastRatio,
  formatColorCodes,
  parseColorCode,
  readableForeground,
  rgbToHex,
} from './color'

describe('parseColorCode', () => {
  it('parses shorthand hex', () => {
    const parsed = parseColorCode('#abc')
    expect(parsed).not.toBeNull()
    expect(rgbToHex(parsed!.rgb)).toBe('#AABBCC')
  })

  it('parses lowercase hex with whitespace', () => {
    const parsed = parseColorCode(' #4f46e5 ')
    expect(parsed).not.toBeNull()
    expect(rgbToHex(parsed!.rgb)).toBe('#4F46E5')
  })

  it('parses spaced rgb', () => {
    const parsed = parseColorCode('rgb( 79, 70, 229 )')
    expect(parsed).not.toBeNull()
    expect(rgbToHex(parsed!.rgb)).toBe('#4F46E5')
  })

  it('parses hsl', () => {
    const parsed = parseColorCode('hsl(0, 100%, 50%)')
    expect(parsed).not.toBeNull()
    expect(rgbToHex(parsed!.rgb)).toBe('#FF0000')
  })

  it('rejects malformed codes', () => {
    expect(parseColorCode('#zzz')).toBeNull()
    expect(parseColorCode('rgb(300,0,0)')).toBeNull()
    expect(parseColorCode('')).toBeNull()
    expect(parseColorCode('hsl(400, 100%, 50%)')).toBeNull()
  })
})

describe('formatColorCodes', () => {
  it('converts red to every format', () => {
    expect(formatColorCodes({ r: 255, g: 0, b: 0 })).toEqual({
      hex: '#FF0000',
      rgb: 'rgb(255, 0, 0)',
      hsl: 'hsl(0, 100%, 50%)',
      cmyk: 'cmyk(0%, 100%, 100%, 0%)',
    })
  })

  it('converts black and white to cmyk', () => {
    expect(formatColorCodes({ r: 0, g: 0, b: 0 }).cmyk).toBe('cmyk(0%, 0%, 0%, 100%)')
    expect(formatColorCodes({ r: 255, g: 255, b: 255 }).cmyk).toBe('cmyk(0%, 0%, 0%, 0%)')
  })
})

describe('readability helpers', () => {
  it('computes contrast', () => {
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 2)
    expect(contrastRatio({ r: 79, g: 70, b: 229 }, { r: 79, g: 70, b: 229 })).toBe(1)
  })

  it('picks a readable foreground', () => {
    expect(readableForeground({ r: 255, g: 255, b: 255 })).toBe('#111111')
    expect(readableForeground({ r: 0, g: 0, b: 0 })).toBe('#FFFFFF')
  })
})
