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

  it('ignores an off-white background when pixel dimensions are known', () => {
    const data = pixels(
      [245, 245, 245, 255], [245, 245, 245, 255], [245, 245, 245, 255], [245, 245, 245, 255],
      [245, 245, 245, 255], [255, 0, 0, 255], [255, 0, 0, 255], [245, 245, 245, 255],
      [245, 245, 245, 255], [245, 245, 245, 255], [245, 245, 245, 255], [245, 245, 245, 255],
    )
    const result = extractPaletteFromPixels(data, 4, 3)
    expect(result).toHaveLength(1)
    expect(result[0].hex).toBe('#FF0000')
  })

  it('keeps a white mark on a dark background', () => {
    const data = pixels(
      [17, 17, 17, 255], [17, 17, 17, 255], [17, 17, 17, 255],
      [17, 17, 17, 255], [255, 255, 255, 255], [17, 17, 17, 255],
      [17, 17, 17, 255], [17, 17, 17, 255], [17, 17, 17, 255],
    )
    const result = extractPaletteFromPixels(data, 3, 3)
    expect(result).toHaveLength(1)
    expect(result[0].hex).toBe('#FFFFFF')
  })

  it('ignores a white background even when the logo touches the border', () => {
    const r: [number, number, number, number] = [255, 0, 0, 255]
    const w: [number, number, number, number] = [255, 255, 255, 255]
    const result = extractPaletteFromPixels(pixels(
      r, r, r, r,
      w, w, w, w,
      w, w, w, w,
      r, r, r, w,
    ), 4, 4)
    expect(result).toHaveLength(1)
    expect(result[0].hex).toBe('#FF0000')
  })

  it('keeps a white mark on a transparent background', () => {
    const clear: [number, number, number, number] = [0, 0, 0, 0]
    const white: [number, number, number, number] = [255, 255, 255, 255]
    const result = extractPaletteFromPixels(pixels(
      clear, clear, clear,
      clear, white, clear,
      clear, clear, clear,
    ), 3, 3)
    expect(result).toHaveLength(1)
    expect(result[0].hex).toBe('#FFFFFF')
  })

  it('keeps a saturated dark logo tile as a brand colour', () => {
    const data = pixels(
      [10, 20, 60, 255], [10, 20, 60, 255], [10, 20, 60, 255],
      [10, 20, 60, 255], [255, 255, 255, 255], [10, 20, 60, 255],
      [10, 20, 60, 255], [10, 20, 60, 255], [10, 20, 60, 255],
    )
    const result = extractPaletteFromPixels(data, 3, 3)
    expect(result.map((color) => color.hex)).toContain('#0A143C')
  })

  it('makes share percentages add up to 100', () => {
    const result = extractPaletteFromPixels(pixels(
      [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255],
    ))
    expect(result.reduce((sum, color) => sum + color.share, 0)).toBe(100)
  })

  it('keeps a solid image when every pixel looks like background', () => {
    const result = extractPaletteFromPixels(pixels(
      [10, 90, 200, 255], [10, 90, 200, 255], [10, 90, 200, 255], [10, 90, 200, 255],
    ), 2, 2)
    expect(result).toHaveLength(1)
    expect(result[0].hex).toBe('#0A5AC8')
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

  it('routes SVG files through the Image path and rasterises a viewBox without intrinsic size', async () => {
    const drawImage = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn())
    vi.stubGlobal('Image', class {
      naturalWidth = 0
      naturalHeight = 0
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        this.onload?.()
      }
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      getImageData: () => ({ data: pixels([255, 0, 0, 255], [255, 0, 0, 255]) }),
    } as unknown as CanvasRenderingContext2D)

    const svg = new File(['<svg viewBox="0 0 200 100"></svg>'], 'logo.svg', { type: 'image/svg+xml' })
    await extractPaletteFromFile(svg)

    expect(createImageBitmap).not.toHaveBeenCalled()
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 160, 80)
  })
})
