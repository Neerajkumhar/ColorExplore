import { rgbToHex, rgbToHsl, type RGB } from './color'

export type ExtractedColor = { rgb: RGB; hex: string; share: number }

const MAX_EDGE = 160
const BUCKET_SIZE = 24
const MAX_COLORS = 6
const MIN_DISTANCE = 45
const MIN_ALPHA = 200
const WHITE_THRESHOLD = 245
const MAX_BYTES = 10 * 1024 * 1024

const EMPTY_ERROR = 'We could not find any colours in that image.'
const TYPE_ERROR = 'Please choose a PNG, JPG, WEBP or SVG image.'
const SIZE_ERROR = 'That image is too large. Try one under 10 MB.'
const DECODE_ERROR = 'That image could not be opened. Try another file.'

type Bucket = { sumR: number; sumG: number; sumB: number; count: number }
type LoadedImage = { source: CanvasImageSource; width: number; height: number; close?: () => void }

function isUsablePixel(data: Uint8ClampedArray, index: number): boolean {
  const r = data[index]
  const g = data[index + 1]
  const b = data[index + 2]
  return data[index + 3] >= MIN_ALPHA && !(r > WHITE_THRESHOLD && g > WHITE_THRESHOLD && b > WHITE_THRESHOLD)
}

function distanceSquared(a: RGB, b: RGB): number {
  const dr = a.r - b.r
  const dg = a.g - b.g
  const db = a.b - b.b
  return dr * dr + dg * dg + db * db
}

export function extractPaletteFromPixels(data: Uint8ClampedArray): ExtractedColor[] {
  const buckets = new Map<number, Bucket>()

  for (let i = 0; i + 3 < data.length; i += 4) {
    if (!isUsablePixel(data, i)) continue
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const key = (Math.floor(r / BUCKET_SIZE) << 16) | (Math.floor(g / BUCKET_SIZE) << 8) | Math.floor(b / BUCKET_SIZE)
    const bucket = buckets.get(key)
    if (bucket) {
      bucket.sumR += r
      bucket.sumG += g
      bucket.sumB += b
      bucket.count += 1
    } else {
      buckets.set(key, { sumR: r, sumG: g, sumB: b, count: 1 })
    }
  }

  if (buckets.size === 0) throw new Error(EMPTY_ERROR)

  const candidates = [...buckets.values()]
    .map((bucket) => {
      const rgb = {
        r: Math.round(bucket.sumR / bucket.count),
        g: Math.round(bucket.sumG / bucket.count),
        b: Math.round(bucket.sumB / bucket.count),
      }
      const saturation = rgbToHsl(rgb).s
      return { rgb, score: bucket.count * (0.6 + 0.4 * (saturation / 100)) }
    })
    .sort((a, b) => b.score - a.score)

  const seeds: RGB[] = []
  for (const candidate of candidates) {
    if (seeds.length >= MAX_COLORS) break
    if (seeds.every((seed) => distanceSquared(seed, candidate.rgb) >= MIN_DISTANCE * MIN_DISTANCE)) {
      seeds.push(candidate.rgb)
    }
  }

  if (seeds.length === 0) throw new Error(EMPTY_ERROR)

  const shares = new Array<number>(seeds.length).fill(0)
  let total = 0
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (!isUsablePixel(data, i)) continue
    total += 1
    const rgb = { r: data[i], g: data[i + 1], b: data[i + 2] }
    let nearest = 0
    let nearestDistance = Infinity
    for (let seed = 0; seed < seeds.length; seed += 1) {
      const distance = distanceSquared(rgb, seeds[seed])
      if (distance < nearestDistance) {
        nearest = seed
        nearestDistance = distance
      }
    }
    shares[nearest] += 1
  }

  return seeds.map((rgb, index) => ({
    rgb,
    hex: rgbToHex(rgb),
    share: Math.round((shares[index] / total) * 100),
  }))
}

function loadImage(file: File): Promise<LoadedImage> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file).then((bitmap) => ({
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    }))
  }

  return new Promise<LoadedImage>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () =>
      resolve({
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        close: () => URL.revokeObjectURL(url),
      })
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(DECODE_ERROR))
    }
    image.src = url
  })
}

export async function extractPaletteFromFile(file: File): Promise<ExtractedColor[]> {
  if (!file.type.startsWith('image/')) throw new Error(TYPE_ERROR)
  if (file.size > MAX_BYTES) throw new Error(SIZE_ERROR)

  try {
    const image = await loadImage(file)
    try {
      const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error(DECODE_ERROR)
      context.drawImage(image.source, 0, 0, canvas.width, canvas.height)
      return extractPaletteFromPixels(context.getImageData(0, 0, canvas.width, canvas.height).data)
    } finally {
      image.close?.()
    }
  } catch (error) {
    if (error instanceof Error && error.message === EMPTY_ERROR) throw error
    throw new Error(DECODE_ERROR)
  }
}
