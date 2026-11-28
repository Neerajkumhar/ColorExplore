# ColorExplore Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a clean React + Tailwind site where a brand enters a colour code and gets the exact same colour plus tuned palettes for logo, website and print.

**Architecture:** Client-side only Vite SPA. A dependency-free colour engine parses codes and derives HEX/RGB/HSL/CMYK and harmony swatches; one palette pipeline produces data shaped per use case; React components render a single scrolling page with frosted-glass surfaces. No backend, routing or accounts.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Vitest for pure-logic tests, Google Fonts (Instrument Sans + Instrument Serif), inline SVG icons.

**Spec:** `docs/superpowers/specs/2026-11-28-color-explore-design.md`

## Global Constraints

- React + Tailwind CSS only; no UI component library, no icon package, no colour library.
- Google Fonts `Instrument Sans` (UI) and `Instrument Serif` (hero headline), loaded in `index.html` with preconnect; `system-ui` only as fallback.
- Apple-style glass: `bg-white/60`, `backdrop-blur-xl`, hairline `border-white/70`, soft shadow. No purple/blue AI gradient, no neon glow, no emoji.
- Client-side only. No API keys, no runtime network calls except font loading.
- CMYK values are explicitly labelled approximate reference; final print uses the original brand code.
- Node v26; `npm.cmd` is required on this machine (`npm.ps1` is blocked by PowerShell execution policy).
- Repo is not initialised yet: Task 1 step 1 runs `git init`.

## Review Focus

These inputs are where a reasonable user would expect sane behaviour and the spec is silent. Each is pinned to a test in its owning task.

- Malformed or empty code (`#zzz`, `rgb(300,0,0)`, `''`) → parse returns `null`, last valid colour stays on screen, inline error only. → Task 2 `rejects malformed codes` + Task 4 manual check.
- Neutral inputs (`#000000`, `#FFFFFF`, `#808080`) → five distinct lightness steps, no NaN, no five identical greys. → Task 3 `produces a lightness ramp for neutrals`.
- 3-digit shorthand (`#abc`) → expands to `#AABBCC`. → Task 2 `parses shorthand hex`.
- Case and whitespace (`#4f46e5 `, `rgb( 79, 70, 229 )`) → parses successfully. → Task 2 `parses lowercase hex with whitespace` and `parses spaced rgb`.
- Readability on generated swatches → dark swatch gets white foreground, light swatch gets dark foreground (≥4.5:1 where possible). → Task 3 `picks a readable foreground`.
- CMYK promise → black is `k:100`, white is `k:0`, and the Print tab shows the approximate-reference note. → Task 2 `converts black and white to cmyk` + Task 6 manual check.

---

## File Structure

- `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json` — scaffold, scripts, fonts.
- `src/main.tsx`, `src/App.tsx` — mount and single-page composition/state.
- `src/index.css` — Tailwind import, font variables, glass utility classes, canvas wash.
- `src/lib/color.ts`, `src/lib/color.test.ts` — parse, convert, contrast, harmony primitives.
- `src/data/paletteRules.ts`, `src/data/paletteRules.test.ts` — harmony definitions and use-case shaping.
- `src/lib/clipboard.ts` — copy-to-clipboard helper.
- `src/components/Header.tsx`, `Hero.tsx`, `ColorInput.tsx`, `ColorDetail.tsx`, `PaletteGallery.tsx`, `Footer.tsx` — one responsibility each.

---

### Task 1: Scaffold Vite + React + TS + Tailwind + fonts

**Files:**
- Create: `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`
- Create: `src/main.tsx`, `src/App.tsx` (temporary placeholder), `src/index.css`

**Interfaces:**
- Produces: scripts `dev`, `build`, `preview`, `test`; Tailwind v4 active via `@tailwindcss/vite`; font globals `--font-sans` and `--font-serif`; CSS class `.glass-card` available to later components.

- [ ] **Step 1: Initialise git**

Run: `git init`
Expected: empty repository ready in `C:\Users\Lenovo\Desktop\ColorExplore`.

- [ ] **Step 2: Create scaffold config files**

`package.json`: name `color-explore`, private, type `module`, scripts `dev: vite`, `build: tsc -b && vite build`, `preview: vite preview`, `test: vitest run`. Dependencies: `react`, `react-dom`. Dev dependencies: `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `typescript`, `vite`, `vitest`, `tailwindcss`, `@tailwindcss/vite`. Use versions resolved by `latest` compatible with Node 26.

`index.html`: root div, `lang="en"`, title `ColorExplore — One colour, every place`, preconnect to `fonts.googleapis.com` and `fonts.gstatic.com`, Google Fonts link for `Instrument+Sans:wght@400;500;600;700` and `Instrument+Serif:ital@0;1`.

`vite.config.ts`: `defineConfig` with `react()` and `tailwindcss()` plugins. `tsconfig.json` / `tsconfig.node.json`: standard Vite React-TS settings with `strict: true`, `noEmit: true`, `moduleResolution: bundler`, `jsx: react-jsx`, `types: ["vite/client"]`.

- [ ] **Step 3: Create base styles and placeholder app**

`src/index.css`: `@import "tailwindcss";`, `@theme` block mapping `--font-sans: "Instrument Sans", system-ui, sans-serif` and `--font-serif: "Instrument Serif", Georgia, serif`; body uses `font-sans` on a soft off-white `#FAFAF8` canvas with `color: #1C1C1A`; a `.glass-card` class with `background: rgba(255,255,255,0.6)`, `backdrop-filter: blur(24px)`, `border: 1px solid rgba(255,255,255,0.75)`, `box-shadow: 0 20px 60px -30px rgba(20,20,20,0.25)`, `border-radius: 24px`.

`src/main.tsx`: render `<App />` into `#root` with React 19 `createRoot`. `src/App.tsx`: placeholder `<main className="min-h-screen p-10 font-sans">ColorExplore</main>`.

- [ ] **Step 4: Install and verify build**

Run: `npm.cmd install`
Expected: `node_modules` created, no peer dependency errors.

Run: `npm.cmd run build`
Expected: PASS — `dist/` produced with no TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add . && git commit -m "chore: scaffold React, Tailwind and fonts"
```

---

### Task 2: Colour engine

**Files:**
- Create: `src/lib/color.ts`
- Test: `src/lib/color.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces (all exported from `src/lib/color.ts`):
  - `type RGB = { r: number; g: number; b: number }` (0–255 integers)
  - `type HSL = { h: number; s: number; l: number }` (degrees 0–360, percentages 0–100)
  - `type CMYK = { c: number; m: number; y: number; k: number }` (percentages 0–100)
  - `type ColorCodes = { hex: string; rgb: string; hsl: string; cmyk: string }`
  - `parseColorCode(input: string): { rgb: RGB; hsl: HSL } | null` — accepts `#RGB`, `#RRGGBB`, `rgb(r,g,b)`, `hsl(h,s%,l%)`; trims and is case-insensitive.
  - `rgbToHex(rgb: RGB): string` — uppercase `#RRGGBB`.
  - `rgbToHsl(rgb: RGB): HSL`, `hslToRgb(hsl: HSL): RGB`, `rgbToCmyk(rgb: RGB): CMYK`.
  - `formatColorCodes(rgb: RGB): ColorCodes` — display strings, e.g. `#FF0000`, `rgb(255, 0, 0)`, `hsl(0, 100%, 50%)`, `cmyk(0%, 100%, 100%, 0%)`.
  - `contrastRatio(a: RGB, b: RGB): number` — WCAG ratio, same colour returns 1, black vs white returns 21.
  - `readableForeground(bg: RGB): string` — returns `#FFFFFF` or `#111111`, whichever has the higher contrast ratio.
  - `withHue(hsl: HSL, deltaDegrees: number): RGB` and `withLightness(hsl: HSL, deltaPercent: number): RGB` — clamp lightness to 4–96 and saturation to 0–100.

- [ ] **Step 1: Write failing tests**

`src/lib/color.test.ts`, using `describe/it/expect` from `vitest`:
- `parses shorthand hex`: `parseColorCode('#abc')` → `{ hex: '#AABBCC' }` after `rgbToHex`.
- `parses lowercase hex with whitespace`: `parseColorCode(' #4f46e5 ')` → `rgbToHex(...) === '#4F46E5'`.
- `parses spaced rgb`: `parseColorCode('rgb( 79, 70, 229 )')` → `rgbToHex(...) === '#4F46E5'`.
- `parses hsl`: `parseColorCode('hsl(0, 100%, 50%)')` → `rgbToHex(...) === '#FF0000'`.
- `rejects malformed codes`: `parseColorCode('#zzz')`, `parseColorCode('rgb(300,0,0)')`, `parseColorCode('')` all `toBeNull()`.
- `converts red to every format`: `formatColorCodes({r:255,g:0,b:0})` → `{ hex: '#FF0000', rgb: 'rgb(255, 0, 0)', hsl: 'hsl(0, 100%, 50%)', cmyk: 'cmyk(0%, 100%, 100%, 0%)' }`.
- `converts black and white to cmyk`: black → `cmyk(0%, 0%, 0%, 100%)`, white → `cmyk(0%, 0%, 0%, 0%)`.
- `computes contrast`: `contrastRatio(black, white) === 21` within 0.01; same colour `=== 1`.
- `picks readable foreground`: `readableForeground({r:255,g:255,b:255}) === '#111111'`, `readableForeground({r:0,g:0,b:0}) === '#FFFFFF'`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test`
Expected: FAIL — cannot resolve `../lib/color` / module not found.

- [ ] **Step 3: Implement `src/lib/color.ts`**

Implement the exact signatures above. Use integer-rounded conversions, HSL hue in degrees and S/L in percent. Naive RGB→CMYK: `k = 1 - max(r,g,b)/255`; derive c/m/y from k with zero-division guard. Regex validation with full-string anchors and range checks (r/g/b 0–255, h 0–360, s/l 0–100). Do not add dependencies.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm.cmd test`
Expected: all 9 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/color.ts src/lib/color.test.ts && git commit -m "feat: add colour parsing and conversion engine"
```

---

### Task 3: Palette families and use-case shaping

**Files:**
- Create: `src/data/paletteRules.ts`
- Test: `src/data/paletteRules.test.ts`

**Interfaces:**
- Consumes: `RGB`, `HSL`, `formatColorCodes`, `readableForeground`, `withHue`, `withLightness`, `rgbToHex` from `src/lib/color.ts`.
- Produces (exported from `src/data/paletteRules.ts`):
  - `type UseCase = 'logo' | 'website' | 'print'`
  - `type Swatch = { name: string; color: RGB; codes: ColorCodes; foreground: string; note?: string }`
  - `type PaletteFamily = { id: string; name: string; description: string; swatches: Swatch[] }`
  - `type HarmonyRule = { id: string; name: string; description: string; hueOffsets: number[]; lightnessOffsets: number[] }`
  - `const HARMONIES: HarmonyRule[]` — exactly five: `monochromatic`, `analogous`, `complementary`, `split-complementary`, `triadic`; each with five offsets. Monochromatic uses hue offsets `[0,0,0,0,0]` and lightness offsets `[-30,-15,0,15,30]`.
  - `buildPaletteFamily(harmony: HarmonyRule, base: HSL, useCase: UseCase): PaletteFamily` — five swatches; for `base.s < 8` ignore hue offsets and use a neutral lightness ramp `[88, 70, 52, 34, 16]` with `s = 0`; otherwise apply each hue/lightness offset via `withHue`/`withLightness`. Swatch names by use case: logo `['Primary','Secondary','Accent','Neutral light','Neutral dark']`, website `['Base','Accent','Tint','Soft','Deep']`, print `['Ink 1','Ink 2','Ink 3','Ink 4','Ink 5']`. Every print swatch carries `note: 'CMYK reference only — use the original brand code for final print'`.

- [ ] **Step 1: Write failing tests**

`src/data/paletteRules.test.ts`:
- `has five harmony families`: `HARMONIES.map(h => h.id)` equals the five ids above; each offsets array has length 5.
- `keeps the base colour in the monochromatic centre`: `buildPaletteFamily(HARMONIES[0], {h:0,s:100,l:50}, 'logo').swatches[2].codes.hex === '#FF0000'` (pure red round-trips exactly through HSL, so this assertion is stable).
- `produces five valid swatches per family`: for every harmony and use case, `swatches.length === 5` and each `codes.hex` matches `/^#[0-9A-F]{6}$/`.
- `produces a lightness ramp for neutrals`: `buildPaletteFamily(HARMONIES[1], {h:0,s:0,l:50}, 'website')` → five distinct hex values, all with equal RGB channels, none `NaN`.
- `picks a readable foreground`: for a near-white swatch `foreground === '#111111'`, for a near-black swatch `foreground === '#FFFFFF'`.
- `changes output per use case`: swatch names for `logo`, `website`, `print` differ; print swatches all have the CMYK note.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm.cmd test`
Expected: FAIL — cannot resolve `../data/paletteRules`.

- [ ] **Step 3: Implement `src/data/paletteRules.ts`**

Implement the exact signatures and data above. Generate the five swatches from the harmony offsets, then attach codes/foreground/note. Keep all use-case variations in this one file; no React imports.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm.cmd test`
Expected: all tests from Tasks 2 and 3 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/paletteRules.ts src/data/paletteRules.test.ts && git commit -m "feat: add harmony palettes and use-case shaping"
```

---

### Task 4: Page shell, header, hero and code input

**Files:**
- Create: `src/components/Header.tsx`, `src/components/Hero.tsx`, `src/components/ColorInput.tsx`
- Modify: `src/App.tsx`, `src/index.css`

**Interfaces:**
- Consumes: `parseColorCode`, `rgbToHex` from `src/lib/color.ts`; `RGB` type.
- Produces:
  - `Header()` — glass navigation with wordmark `ColorExplore` and anchor links `#how-it-works`, `#palettes`.
  - `Hero()` — serif headline, one-line subcopy, no decorative blobs.
  - `ColorInput(props: { value: string; onChange: (value: string) => void; onApply: () => void; preview: RGB; error: string | null })` — labelled input with `aria-label="Colour code"`, `Apply` button, Enter submits via a `<form>`, live preview chip using `rgbToHex(preview)`, inline error with `role="alert"`.
  - `App()` — state `input` (initial `'#4F46E5'`), `color` (initial parsed `#4F46E5`), `useCase` (initial `'website'`); `parsed = parseColorCode(input)`; `preview = parsed?.rgb ?? color`; `error = input.trim() && !parsed ? 'That code does not look right. Try #4F46E5 or rgb(79, 70, 229).' : null`; `onApply` commits `preview` only when `parsed` exists.

- [ ] **Step 1: Implement the components and wire App state**

Create the three components and replace the placeholder `App.tsx`. Use Tailwind utilities plus `.glass-card`. Keep the page single-column, max width ~1100px, generous spacing. The input card sits under the hero copy and shows the live colour chip.

- [ ] **Step 2: Verify build**

Run: `npm.cmd run build`
Expected: PASS with no TypeScript errors.

- [ ] **Step 3: Manual check in dev server**

Run: `npm.cmd run dev -- --host 127.0.0.1`
Check in a browser: page renders with Instrument fonts and glass card; typing `#FF0000` turns the chip red before Apply; Apply keeps it red after blur; typing `#zzz` shows the inline error and keeps the last valid colour; Enter submits the form.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/index.css src/components && git commit -m "feat: add page shell and colour code input"
```

---

### Task 5: Colour detail card and copy helper

**Files:**
- Create: `src/components/ColorDetail.tsx`, `src/lib/clipboard.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `formatColorCodes`, `readableForeground`, `RGB` from `src/lib/color.ts`.
- Produces:
  - `copyText(text: string): Promise<boolean>` — uses `navigator.clipboard.writeText` with a hidden textarea/`document.execCommand('copy')` fallback; returns success.
  - `ColorDetail(props: { color: RGB })` — large swatch showing the exact colour with `readableForeground(color)` text, plus four code rows (HEX, RGB, HSL, CMYK) each with a copy button and brief `Copied` feedback; CMYK row labelled `CMYK (approx.)`.

- [ ] **Step 1: Implement `copyText` and `ColorDetail`**

Render the four code values from `formatColorCodes(color)`. Icon buttons use inline SVG and `aria-label={`Copy ${label}`}`. Feedback resets after ~1.5s using state; clear timers on unmount.

- [ ] **Step 2: Wire into `App`**

Place `<ColorDetail color={color} />` below the input section with `id="how-it-works"`.

- [ ] **Step 3: Verify build and manual copy**

Run: `npm.cmd run build` → PASS.
In the dev server: enter `#000000`, detail card shows black with white text and `cmyk(0%, 0%, 0%, 100%)`; clicking the HEX copy button shows `Copied` and pastes `#000000`.

- [ ] **Step 4: Commit**

```bash
git add src/components/ColorDetail.tsx src/lib/clipboard.ts src/App.tsx && git commit -m "feat: show exact colour codes with copy buttons"
```

---

### Task 6: Palette gallery with use-case tabs

**Files:**
- Create: `src/components/PaletteGallery.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `HARMONIES`, `buildPaletteFamily`, `UseCase`, `PaletteFamily`, `Swatch` from `src/data/paletteRules.ts`; `copyText` from `src/lib/clipboard.ts`; `HSL` from `src/lib/color.ts`.
- Produces:
  - `PaletteGallery(props: { hsl: HSL; useCase: UseCase; onUseCaseChange: (useCase: UseCase) => void })` — three tab buttons (`Logo`, `Website`, `Print`) with `role="tab"`/`aria-selected`; renders five family cards from `HARMONIES.map(h => buildPaletteFamily(h, hsl, useCase))`; each card shows family name, description, five swatches with swatch name + hex, per-swatch copy button, and a `Copy palette` button that joins HEX codes with commas. Print cards display the CMYK approximate note once per card, not five times.

- [ ] **Step 1: Implement `PaletteGallery`**

Keep cards compact and aligned in a responsive grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`). Use `.glass-card`, thin swatch strips with rounded corners, foreground text from `swatch.foreground`. Tab state is owned by `App`; the component is controlled.

- [ ] **Step 2: Wire into `App`**

Pass the committed colour's HSL (from `parseColorCode(rgbToHex(color))` or `rgbToHsl(color)`) and `useCase`; add `id="palettes"` to the section.

- [ ] **Step 3: Verify tabs and copy**

Run: `npm.cmd run build` → PASS.
In the dev server: changing tabs changes swatch names (Primary/Base/Ink 1); print tab shows the approximate-reference note; `Copy palette` copies five hex codes; all five families render for `#4F46E5` and for `#000000`.

- [ ] **Step 4: Commit**

```bash
git add src/components/PaletteGallery.tsx src/App.tsx && git commit -m "feat: add use-case palette gallery"
```

---

### Task 7: Footer, final polish and verification

**Files:**
- Create: `src/components/Footer.tsx`
- Modify: `src/App.tsx`, `src/index.css`, components as needed

**Interfaces:**
- Consumes: nothing new.
- Produces: `Footer()` — one-line note: correctness of the exact code, not a print standard; no links to fake pages.

- [ ] **Step 1: Add footer and responsive polish**

Add footer. Check mobile widths (375px) and desktop (1440px): no horizontal scroll, readable type scale, visible focus rings on every control, reduced-motion respected for any transition. Keep colour wash low-saturation and derived from the selected colour.

- [ ] **Step 2: Run full verification**

Run: `npm.cmd test` → all tests PASS.
Run: `npm.cmd run build` → PASS.
Manual browser sweep: exact colour rendered for a pasted code, invalid input handled, all three tabs, copy actions, keyboard-only use, no AI-template visual cues.

- [ ] **Step 3: Commit**

```bash
git add . && git commit -m "feat: polish responsive glass UI and verify"
```

---

## Self-Review Notes

- Spec coverage: React/Tailwind/fonts/glass (Tasks 1, 4, 7), exact code in/out and all formats (Tasks 2, 4, 5), multiple palettes and use cases (Task 3, 6), copy and accessibility (Tasks 5, 6, 7), no backend (architecture), CMYK informational (Task 3 note + Task 5 label).
- Types stay consistent: `RGB`, `HSL`, `ColorCodes`, `UseCase`, `Swatch`, `PaletteFamily` are defined once and reused by exact name.
- No task writes application code before its tests exist for the pure-logic layers; UI layers are verified by build plus a concrete manual check.
