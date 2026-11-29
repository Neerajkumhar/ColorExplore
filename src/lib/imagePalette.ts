import { rgbToHex, rgbToHsl, type RGB } from './color'

export type ExtractedColor = { rgb: RGB; hex: string; share: number }

const MAX_EDGE = 160
const BUCKET_SIZE = 24
const MAX_COLORS = 6
const MIN_DISTANCE = 45
const BACKGROUND_TOLERANCE = 45
const DEFAULT_SVG_SIZE = 512
const MIN_ALPHA = 200
const WHITE_THRESHOLD = 245
const MAX_BYTES = 10 * 1024 * 1024
const SVG_TYPE = 'image/svg+xml'

const EMPTY_ERROR = 'We could not find any colours in that image.'
const TYPE_ERROR = 'Please choose a PNG, JPG, WEBP or SVG image.'
const SIZE_ERROR = 'That image is too large. Try one under 10 MB.'
const DECODE_ERROR = 'That image could not be opened. Try another file.'

type Bucket = { sumR: number; sumG: number; sumB: number; count: number }
type LoadedImage = { source: CanvasImageSource; width: number; height: number; close?: () => void }
type Size = { width: number; height: number }

function bucketKey(r: number, g: number, b: number): number {
  return (Math.floor(r / BUCKET_SIZE) << 16) | (Math.floor(g / BUCKET_SIZE) << 8) | Math.floor(b / BUCKET_SIZE)
}

function centroid(bucket: Bucket): RGB {
  return {
    r: Math.round(bucket.sumR / bucket.count),
    g: Math.round(bucket.sumG / bucket.count),
    b: Math.round(bucket.sumB / bucket.count),
  }
}

function distanceSquared(a: RGB, b: RGB): number {
  const dr = a.r - b.r
  const dg = a.g - b.g
  const db = a.b - b.b
  return dr * dr + dg * dg + db * db
}

function isDarkNeutral(rgb: RGB): boolean {
  const max = Math.max(rgb.r, rgb.g, rgb.b)
  const min = Math.min(rgb.r, rgb.g, rgb.b)
  return max <= 45 && max - min <= 24
}

function isBackgroundLike(rgb: RGB): boolean {
  const max = Math.max(rgb.r, rgb.g, rgb.b)
  const min = Math.min(rgb.r, rgb.g, rgb.b)
  const spread = max - min
  return (min >= 225 && spread <= 30) || isDarkNeutral(rgb)
}

function isNearWhite(r: number, g: number, b: number): boolean {
  return r > WHITE_THRESHOLD && g > WHITE_THRESHOLD && b > WHITE_THRESHOLD
}

function isUsablePixel(data: Uint8ClampedArray, index: number, background: RGB | null, useNearWhiteRule: boolean): boolean {
  if (data[index + 3] < MIN_ALPHA) return false
  const r = data[index]
  const g = data[index + 1]
  const b = data[index + 2]
  if (background && distanceSquared({ r, g, b }, background) < BACKGROUND_TOLERANCE * BACKGROUND_TOLERANCE) {
    return false
  }
  if (useNearWhiteRule && isNearWhite(r, g, b)) return false
  return true
}

function nearWhiteDominatesOpaquePixels(data: Uint8ClampedArray): boolean {
  let opaque = 0
  let nearWhite = 0
  let hasTransparent = false
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < MIN_ALPHA) {
      hasTransparent = true
      continue
    }
    opaque += 1
    if (isNearWhite(data[i], data[i + 1], data[i + 2])) nearWhite += 1
  }
  return !hasTransparent && opaque > 0 && nearWhite / opaque >= 0.5
}

function dominantBorderColor(data: Uint8ClampedArray, width: number, height: number): RGB | null {
  const counts = new Map<number, Bucket>()
  const add = (index: number) => {
    if (data[index + 3] < MIN_ALPHA) return
    const r = data[index]
    const g = data[index + 1]
    const b = data[index + 2]
    const key = bucketKey(r, g, b)
    const bucket = counts.get(key)
    if (bucket) {
      bucket.sumR += r
      bucket.sumG += g
      bucket.sumB += b
      bucket.count += 1
    } else {
      counts.set(key, { sumR: r, sumG: g, sumB: b, count: 1 })
    }
  }

  for (let x = 0; x < width; x += 1) {
    add(x * 4)
    add(((height - 1) * width + x) * 4)
  }
  for (let y = 1; y < height - 1; y += 1) {
    add(y * width * 4)
    add((y * width + width - 1) * 4)
  }

  let dominant: Bucket | null = null
  for (const bucket of counts.values()) {
    if (!dominant || bucket.count > dominant.count) dominant = bucket
  }
  return dominant ? centroid(dominant) : null
}

function findBackground(data: Uint8ClampedArray, width: number, height: number): RGB | null {
  const candidate = dominantBorderColor(data, width, height)
  if (!candidate || !isBackgroundLike(candidate)) return null
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < MIN_ALPHA) continue
    const rgb = { r: data[i], g: data[i + 1], b: data[i + 2] }
    if (distanceSquared(rgb, candidate) >= BACKGROUND_TOLERANCE * BACKGROUND_TOLERANCE) return candidate
  }
  return null
}

export function extractPaletteFromPixels(
  data: Uint8ClampedArray,
  width?: number,
  height?: number,
): ExtractedColor[] {
  const hasDimensions =
    typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0
  const background = hasDimensions ? findBackground(data, width!, height!) : null
  const useNearWhiteRule = !hasDimensions
    ? true
    : background !== null
      ? !isDarkNeutral(background)
      : nearWhiteDominatesOpaquePixels(data)

  const buckets = new Map<number, Bucket>()
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (!isUsablePixel(data, i, background, useNearWhiteRule)) continue
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const key = bucketKey(r, g, b)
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
      const rgb = centroid(bucket)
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
    if (!isUsablePixel(data, i, background, useNearWhiteRule)) continue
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

  const exact = seeds.map((_, index) => (shares[index] / total) * 100)
  const whole = exact.map(Math.floor)
  let remaining = 100 - whole.reduce((sum, value) => sum + value, 0)
  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - whole[index] }))
    .sort((a, b) => b.fraction - a.fraction)

  while (remaining > 0) {
    whole[byFraction[0].index] += 1
    byFraction.push(byFraction.shift()!)
    remaining -= 1
  }

  return seeds.map((rgb, index) => ({
    rgb,
    hex: rgbToHex(rgb),
    share: whole[index],
  }))
}

async function svgSize(file: File): Promise<Size> {
  try {
    const text = await file.text()
    const match = /viewBox\s*=\s*["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)/i.exec(text)
    if (match) {
      const width = Number(match[1])
      const height = Number(match[2])
      if (width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height)) {
        return { width: Math.ceil(width), height: Math.ceil(height) }
      }
    }
  } catch {
    // Fall through to a square raster size.
  }
  return { width: DEFAULT_SVG_SIZE, height: DEFAULT_SVG_SIZE }
}

function loadViaImage(file: File, fallbackSize: Size): Promise<LoadedImage> {
  return new Promise<LoadedImage>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () =>
      resolve({
        source: image,
        width: image.naturalWidth || fallbackSize.width,
        height: image.naturalHeight || fallbackSize.height,
        close: () => URL.revokeObjectURL(url),
      })
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(DECODE_ERROR))
    }
    image.src = url
  })
}

async function loadImage(file: File): Promise<LoadedImage> {
  if (file.type === SVG_TYPE) return loadViaImage(file, await svgSize(file))
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file)
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    }
  }
  return loadViaImage(file, { width: DEFAULT_SVG_SIZE, height: DEFAULT_SVG_SIZE })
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
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data
      return extractPaletteFromPixels(data, canvas.width, canvas.height)
    } finally {
      image.close?.()
    }
  } catch (error) {
    if (error instanceof Error && error.message === EMPTY_ERROR) throw error
    throw new Error(DECODE_ERROR)
  }
}
