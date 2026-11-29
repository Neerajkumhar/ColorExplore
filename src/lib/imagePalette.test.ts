// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { extractPaletteFromFile, extractPaletteFromPixels } from './imagePalette'

const pixels = (...tuples: [number, number, number, number][]) =>
  Uint8ClampedArray.from(tuples.flat())

afterEach(() => vi.unstubAllGlobals())

describe('extractPaletteFromPixels', () => {
  it('returns a solid colour with full share', () => {
    const result = extractPaletteFromPixels(pixels([255, 0, 0, 255], [255, 0, 0, 255]))
    expect(result).toEqual([{ rgb: { r: 255, g: 0, b: 0 }, hex: '#FF0000', share: 100 }])
  })

  it('ignores near-white background pixels', () => {
    const result = extractPaletteFromPixels(pixels(
      [255, 255, 255, 255], [255, 255, 255, 255], [255, 255, 255, 255],
      [255, 0, 0, 255], [255, 0, 0, 255], [255, 0, 0, 255],
    ))
    expect(result).toHaveLength(1)
    expect(result[0].hex).toBe('#FF0000')
    expect(result[0].share).toBe(100)
  })

  it('ignores transparent pixels and throws when nothing remains', () => {
    expect(() => extractPaletteFromPixels(pixels([255, 0, 0, 0], [0, 0, 255, 100])))
      .toThrow('We could not find any colours in that image.')
  })

  it('merges near-duplicate shades into one swatch', () => {
    const result = extractPaletteFromPixels(pixels(
      [255, 0, 0, 255], [250, 5, 5, 255], [0, 0, 255, 255],
    ))
    expect(result).toHaveLength(2)
  })

  it('returns at most six distinct colours', () => {
    const many: [number, number, number, number][] = [
      [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255],
      [255, 255, 0, 255], [255, 0, 255, 255], [0, 255, 255, 255],
      [120, 40, 10, 255], [10, 40, 120, 255],
    ]
    expect(extractPaletteFromPixels(pixels(...many)).length).toBeLessThanOrEqual(6)
  })
})

describe('extractPaletteFromFile', () => {
  it('rejects non-image files', async () => {
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' })
    await expect(extractPaletteFromFile(file)).rejects.toThrow('Please choose a PNG, JPG, WEBP or SVG image.')
  })

  it('rejects images over 10 MB', async () => {
    const file = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })
    await expect(extractPaletteFromFile(file)).rejects.toThrow('That image is too large. Try one under 10 MB.')
  })

  it('decodes through canvas and returns colours', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({
      width: 2, height: 1, close: vi.fn(),
    }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
      getImageData: () => ({ data: pixels([255, 0, 0, 255], [255, 0, 0, 255]) }),
    } as unknown as CanvasRenderingContext2D)

    const file = new File(['x'], 'logo.png', { type: 'image/png' })
    await expect(extractPaletteFromFile(file)).resolves.toEqual([
      { rgb: { r: 255, g: 0, b: 0 }, hex: '#FF0000', share: 100 },
    ])
  })

  it('reports a decode failure plainly', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode failed')))
    const file = new File(['x'], 'broken.png', { type: 'image/png' })
    await expect(extractPaletteFromFile(file)).rejects.toThrow('That image could not be opened. Try another file.')
  })
})
