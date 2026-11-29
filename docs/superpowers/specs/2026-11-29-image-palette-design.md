# Image → Brand Palette — Design Document

Date: 2026-11-29

## Intent and why

ColorExplore currently asks a brand to type the colour code it already knows. Many people instead have a logo or a brand screenshot in hand and want its colours immediately. This feature lets them paste or drop that image and get both: the real colours found in the image **and** the existing harmony palettes built around the colour they choose from it.

## Goals

- Accept an image by clipboard paste (`Ctrl/Cmd+V`), file browse, and drag-and-drop.
- Extract up to six meaningful colours from the image, entirely inside the browser.
- Show each colour with HEX and its share of the image, with one-click "Use as brand colour".
- Auto-apply the dominant extracted colour so the existing `ColorDetail` and `PaletteGallery` update immediately — no extra submit step.
- Keep the existing code-entry flow untouched as an alternative input.
- Give calm inline errors for wrong file types, oversized files, blank images and decode failures.

## Non-goals

- No image upload to a server, no API calls, no accounts or saved history.
- No editing the image, no OCR, no object recognition, no "AI design suggestions".
- No new runtime dependency and no colour-science library.
- No change to the existing harmony rules, use-case tabs or copy behaviour.

## Anti-goals (what would make this a failure)

- White/transparent logo backgrounds showing up as a "brand colour".
- Near-identical swatches (anti-aliasing shades) crowding out the real brand colours.
- A dropped image silently replacing a colour the user deliberately typed.
- Blocking the main input with a large, unexplained control.

## Constraints

- React + TypeScript + Tailwind v4, Vite; existing glass-card visual language.
- Existing `RGB` / `rgbToHex` / `rgbToHsl` helpers in `src/lib/color.ts` are reused.
- Everything client-side: Canvas pixel read only; object URLs revoked after use.
- Images limited to `image/*` and 10 MB to keep the main thread responsive.
- Tests run on jsdom, so pixel logic must be a pure function separate from Canvas decoding.

## Approaches considered

1. **Canvas + in-house clustering (chosen).** Downscale to ≤160 px, read pixels, drop transparent/near-white background pixels, bucket colours, score by frequency × saturation, greedily pick distinct seeds, then assign pixels to seeds to compute share. Zero dependencies, full control, private by construction. Cost: a moderate utility file plus unit tests.
2. **Ready library (node-vibrant / colorthief).** Faster to write and battle-tested clustering, but adds a runtime dependency and bundle weight, and still needs background handling for white-background logos.
3. **Exact-pixel frequency count.** Smallest code, but anti-aliasing and gradients split one brand colour into dozens of near-identical shades — poor results on real logos.

Approach 1 was picked because the project deliberately keeps its colour engine dependency-free and fully local, and because logo images have specific background/anti-aliasing quirks worth controlling directly.

## How it will be built (decided here)

- **New utility:** `src/lib/imagePalette.ts` exports `ExtractedColor = { rgb, hex, share }`, a pure `extractPaletteFromPixels(data: Uint8ClampedArray): ExtractedColor[]`, and `extractPaletteFromFile(file: File): Promise<ExtractedColor[]>` that validates, decodes with `createImageBitmap` (falling back to `Image` + object URL), downscales and delegates to the pure function.
- **Extraction rules:** skip `alpha < 200`; skip near-white pixels (all channels > 245) as background; quantise into 24-level buckets; score `count × (0.6 + 0.4 × saturation)`; pick at most six colours at least 45 RGB units apart; second pass assigns each remaining pixel to its nearest pick to compute an honest share percentage. Blank results throw a friendly error.
- **New component:** `src/components/ImagePalette.tsx` — a compact glass card placed after `Hero` and before `ColorInput`. Browse button, drop target, global paste listener that ignores pastes into text inputs, busy state, thumbnail with revoked object URL, swatch buttons with HEX/share and "Use", and `role="alert"` errors.
- **App wiring:** `App.tsx` passes `onSelect` that sets both the code field (HEX) and the committed colour, so all existing sections stay in sync. No new page state machine.
- **Copy updates:** hero subcopy mentions pasting a logo; README documents the feature and removes the "no image tools" claim; the new spec is linked there. The original design doc stays as a historical record, with this feature noted as superseding its image non-goal.
- **Tests:** pure-function cases in `src/lib/imagePalette.test.ts` (solid colour, white background, transparency, dedupe, blank image) and a small component test for the dropzone and error display.
- **Verification:** `npm.cmd test` and `npm.cmd run build` must pass; manually check paste, browse, drop, auto-apply and error states.

## Left to the builder

- Exact spacing, wording, and the swatch grid breakpoints, following the existing glass-card style.
- Whether the thumbnail sits above or beside the swatches (recommended: above on mobile, beside on desktop).
- Precise error strings, as long as they stay plain and actionable.
