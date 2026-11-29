# Image → Brand Palette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user paste, drop or upload a logo/screenshot, extract its real colours in-browser, and use any of them as the brand colour that drives the existing colour details and harmony palettes.

**Architecture:** A pure pixel-clustering utility decodes images through Canvas and returns up to six distinct colours with HEX and coverage share. A single glass-card component owns paste/browse/drop input and error states, and reports the chosen colour upward. `App` already owns the committed colour; the new component simply calls a callback that sets both the code field and the committed colour, so all existing sections stay in sync without new state machinery.

**Tech Stack:** React 19, TypeScript 5, Vite 7, Tailwind CSS v4, Vitest 5 + Testing Library, zero new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-image-palette-design.md`

## Global Constraints

- React + TypeScript + Tailwind v4 + Vite; no new runtime dependency.
- Everything client-side; no network calls at runtime except Google Fonts.
- Reuse `RGB`, `rgbToHex`, `rgbToHsl` from `src/lib/color.ts`; do not duplicate colour math.
- Accept only `image/*` files, max 10 MB (`10 * 1024 * 1024` bytes).
- Downscale decoded image so its longest edge is at most 160 px before reading pixels.
- Skip pixels with `alpha < 200` and near-white pixels where all channels `> 245`.
- Quantise into 24-level buckets; score `count * (0.6 + 0.4 * saturation/100)`; keep at most 6 colours at RGB distance ≥ 45 from each other.
- On Windows PowerShell use `npm.cmd` (not `npm`) for every script.
- Tests run under jsdom; keep Canvas decoding separate from pure pixel logic.

## Review Focus

- White-background logo → white must never be offered as a brand colour. Pin with the white-background case in Task 1 Step 1.
- Anti-aliased shading → several near-identical reds must collapse to one swatch. Pin with the near-duplicate case in Task 1 Step 1.
- Fully transparent, blank or corrupt image → friendly error, no crash, previous colours untouched. Pin with the transparent and decode-failure cases in Task 1 Step 1 and the error case in Task 2 Step 1.
- Pasting a text colour code while the page is open → the global paste listener must ignore it. Pin with the paste-in-text-input case in Task 2 Step 1.
- Oversized or non-image file → inline error instead of a failed decode. Pin with the two validation cases in Task 1 Step 1 and the error display case in Task 2 Step 1.

---

### Task 1: Image colour extraction utility

**Files:**
- Create: `src/lib/imagePalette.ts`
- Test: `src/lib/imagePalette.test.ts`

**Interfaces:**
- Consumes: `RGB`, `rgbToHex`, `rgbToHsl` from `src/lib/color.ts`.
- Produces: `ExtractedColor = { rgb: RGB; hex: string; share: number }`; `extractPaletteFromPixels(data: Uint8ClampedArray): ExtractedColor[]`; `extractPaletteFromFile(file: File): Promise<ExtractedColor[]>`. Errors are thrown as `Error` with user-facing messages: `'Please choose a PNG, JPG, WEBP or SVG image.'`, `'That image is too large. Try one under 10 MB.'`, `'We could not find any colours in that image.'`, `'That image could not be opened. Try another file.'`.

- [ ] **Step 1: Write the failing tests**

```ts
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
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm.cmd test -- src/lib/imagePalette.test.ts`
Expected: FAIL — cannot find module `./imagePalette`.

- [ ] **Step 3: Implement `src/lib/imagePalette.ts`**

Define the exported type and two functions from the Interfaces block. For `extractPaletteFromPixels`, re-iterate the array twice: first to accumulate 24-level buckets keyed by `floor(channel / 24)` with summed channels and counts (applying the alpha/near-white filters), then score and greedily select seeds in descending score order, rejecting any candidate whose RGB distance to every selected seed is `< 45`, stopping at six. If no seed was selected, throw the empty-image message. On the second pass, assign each kept pixel to its nearest selected seed by squared RGB distance and compute each `share` as `round(count / keptTotal * 100)`.

For `extractPaletteFromFile`, validate type and size with the exact messages above, decode with `createImageBitmap(file)` when available (otherwise fall back to an `Image` with an object URL, revoked after load), scale the longest edge down to `min(1, 160 / max(width, height))`, draw into a created canvas, read `getImageData`, close the bitmap if it has `close`, and delegate to `extractPaletteFromPixels`. Wrap any decode/canvas failure in the `'That image could not be opened. Try another file.'` error.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm.cmd test -- src/lib/imagePalette.test.ts`
Expected: PASS — 9 tests.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/imagePalette.ts src/lib/imagePalette.test.ts
git commit -m "feat: extract brand colours from image pixels"
```

---

### Task 2: ImagePalette input component

**Files:**
- Create: `src/components/ImagePalette.tsx`
- Test: `src/components/ImagePalette.test.tsx`

**Interfaces:**
- Consumes: `extractPaletteFromFile`, `ExtractedColor` from `../lib/imagePalette`; `RGB` from `../lib/color`.
- Produces: default export `ImagePalette({ onSelect }: { onSelect: (rgb: RGB) => void })`. Visible labels: browse button `Browse image`, hint `Paste an image with Ctrl+V or drag it here`, busy text `Reading image…`, swatch buttons labelled `Use <hex> as brand colour`.

- [ ] **Step 1: Write the failing tests**

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extractPaletteFromFile } from '../lib/imagePalette'
import ImagePalette from './ImagePalette'

vi.mock('../lib/imagePalette', () => ({ extractPaletteFromFile: vi.fn() }))

const extracted = [{ rgb: { r: 11, g: 95, b: 255 }, hex: '#0B5FFF', share: 64 }]

beforeEach(() => {
  vi.mocked(extractPaletteFromFile).mockReset()
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:preview'), revokeObjectURL: vi.fn() })
})
afterEach(cleanup)

describe('ImagePalette', () => {
  it('renders the browse control and paste hint', () => {
    render(<ImagePalette onSelect={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Browse image' })).toBeTruthy()
    expect(screen.getByText(/Paste an image with Ctrl\+V/)).toBeTruthy()
  })

  it('analyses an uploaded file and reports the dominant colour', async () => {
    vi.mocked(extractPaletteFromFile).mockResolvedValue(extracted)
    const onSelect = vi.fn()
    render(<ImagePalette onSelect={onSelect} />)

    fireEvent.change(screen.getByLabelText('Image file'), {
      target: { files: [new File(['x'], 'logo.png', { type: 'image/png' })] },
    })

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(extracted[0].rgb))
    expect(screen.getByText('#0B5FFF')).toBeTruthy()
    expect(screen.getByText('64%')).toBeTruthy()
  })

  it('shows an inline error when extraction fails', async () => {
    vi.mocked(extractPaletteFromFile).mockRejectedValue(new Error('That image is too large. Try one under 10 MB.'))
    render(<ImagePalette onSelect={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Image file'), {
      target: { files: [new File(['x'], 'big.png', { type: 'image/png' })] },
    })

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText(/too large/)).toBeTruthy()
  })

  it('ignores a paste made inside a text input', () => {
    const onSelect = vi.fn()
    render(<><input aria-label="Colour code" /><ImagePalette onSelect={onSelect} /></>)

    fireEvent.paste(screen.getByLabelText('Colour code'), {
      clipboardData: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => new File(['x'], 'x.png') }] },
    })

    expect(extractPaletteFromFile).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm.cmd test -- src/components/ImagePalette.test.tsx`
Expected: FAIL — cannot find module `./ImagePalette`.

- [ ] **Step 3: Implement `src/components/ImagePalette.tsx`**

Use the existing `glass-card` class and the project's restrained type scale (`text-[11px] uppercase tracking-[0.22em]`, `font-serif text-3xl`). Keep a hidden `<input type="file" accept="image/*" id="image-file" aria-label="Image file">` triggered by the browse button. Handle `onDragOver`/`onDragLeave`/`onDrop` on the card with a `dragging` state that only changes the border styling. Use `useEffect` to attach a window `paste` listener that returns early when the event target is an `INPUT`, `TEXTAREA`, or `isContentEditable`, then finds the first `clipboardData.items` entry with `kind === 'file'` and `type.startsWith('image/')`, calls `preventDefault()` and runs the file. Revoke any created object URL in the preview `useEffect` cleanup. On success set colours, set the filename, show the thumbnail, and call `onSelect(colors[0].rgb)`; on failure set the error text, clear colours and preview, and leave `onSelect` untouched. Render each extracted colour as one button containing a colour block, its HEX, its `share` percentage, and the accessible name `Use <hex> as brand colour`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm.cmd test -- src/components/ImagePalette.test.tsx`
Expected: PASS — 4 tests.

- [ ] **Step 5: Commit**

```powershell
git add src/components/ImagePalette.tsx src/components/ImagePalette.test.tsx
git commit -m "feat: add logo paste, drop and upload control"
```

---

### Task 3: Wire into App and update copy/docs

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `src/components/Hero.tsx`
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-11-28-color-explore-design.md`

**Interfaces:**
- Consumes: `ImagePalette` default export with `{ onSelect: (rgb: RGB) => void }` from Task 2.
- Produces: extracted colour committed through `App`'s existing `setInput` / `setColor` pair; no new exported API.

- [ ] **Step 1: Write the failing wiring test in `src/App.test.tsx`**

Add a module mock above the existing imports:

```tsx
vi.mock('./components/ImagePalette', () => ({
  default: ({ onSelect }: { onSelect: (rgb: { r: number; g: number; b: number }) => void }) => (
    <button type="button" onClick={() => onSelect({ r: 1, g: 2, b: 3 })}>Fake extract</button>
  ),
}))
```

Then add this test inside the existing `describe`:

```tsx
it('commits an extracted colour everywhere', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Fake extract' }))
  expect((screen.getByLabelText('Colour code') as HTMLInputElement).value).toBe('#010203')
  expect(screen.getAllByText('#010203').length).toBeGreaterThan(0)
})
```

Add `vi` to the existing vitest import in that file.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm.cmd test -- src/App.test.tsx`
Expected: FAIL — `Fake extract` button not found.

- [ ] **Step 3: Wire the component into `src/App.tsx`**

Import `ImagePalette` and insert `<ImagePalette onSelect={(rgb) => { setInput(rgbToHex(rgb)); setColor(rgb) }} />` between `<Hero />` and the existing `ColorInput` wrapper. Change nothing else in the state logic.

- [ ] **Step 4: Update copy and docs**

In `src/components/Hero.tsx`, extend the subcopy so it invites pasting a logo before mentioning the code option; keep the same two-sentence calm tone. In `README.md`, add a "What it does" bullet for image paste/upload/drop, replace the sentence `No backend, accounts, saved palettes or image tools. Everything runs in the browser.` with a version that keeps "no backend/accounts/saved palettes" and states that image analysis happens locally with nothing uploaded, add `ImagePalette.tsx` and `imagePalette.ts` to the project structure block, and link the new spec under "Design and planning notes". In `docs/superpowers/specs/2026-11-28-color-explore-design.md`, add one line under Non-goals noting that local image colour extraction supersedes the image non-goal as of 2026-11-29.

- [ ] **Step 5: Run the full suite and build**

Run: `npm.cmd test`
Expected: PASS — all existing tests plus the new wiring test.

Run: `npm.cmd run build`
Expected: PASS — TypeScript check and Vite build complete with no errors.

- [ ] **Step 6: Commit**

```powershell
git add src/App.tsx src/App.test.tsx src/components/Hero.tsx README.md docs/superpowers/specs/2026-11-28-color-explore-design.md
git commit -m "feat: connect extracted logo colours to the palette flow"
```
