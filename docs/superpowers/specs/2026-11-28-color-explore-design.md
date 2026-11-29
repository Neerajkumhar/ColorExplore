# ColorExplore — Design Document

Date: 2026-11-28

## Intent and why

A company sells standardised brand colours. A brand buys/chooses a colour there and receives its **colour code** (HEX/RGB/HSL), which it then uses everywhere so its identity stays identical across screen and print. ColorExplore is the companion website: a brand enters that code and immediately sees the exact colour plus a set of matching colour palettes it can use for a logo, website, packaging or anything else. The point is trust and consistency — the code in, the same colour out, useful combinations around it.

## Goals

- Enter a colour code and see that exact colour rendered with all common code formats.
- Generate multiple, genuinely usable palettes derived from the entered colour.
- Let the user pick a use case (Logo / Website / Print) and get palettes tuned for it.
- Copy individual colours or a whole palette to the clipboard in one click.
- Feel calm, premium and Apple-like: restrained glass surfaces, generous spacing, no "AI template" look.

## Non-goals

- No accounts, login, saved palette library, history or backend/database.
- No private company colour tokens; input is a real colour code, not a product SKU.
- No image upload, logo editor, website builder or PDF generation. Local image colour extraction supersedes this image non-goal as of 2026-11-29; see `2026-11-29-image-palette-design.md`.
- No dark mode toggle in this version.
- No payment flow or colour purchasing.

## Anti-goals (what would make this a failure)

- A colour code that renders as a different shade, or formats that disagree with each other.
- Palettes that are random, garish, or ignore contrast/readability.
- A busy dashboard, purple/blue gradient "AI starter" aesthetic, or generic default typography.
- A page that needs explanation before someone can use it.

## Constraints

- React + Tailwind CSS.
- Clean Google Fonts only, no system/AI-template font stacks as the visible face.
- Apple-style glass effect (`backdrop-blur`, translucent surfaces, hairline borders, soft shadows) without hurting readability or contrast.
- Local, client-side only; no API keys, no network calls at runtime except font loading.
- Node v26 is available. `npm.ps1` is blocked by PowerShell's execution policy on this machine; use `npm.cmd` (or `cmd /c npm ...`) for installs/scripts.

## Approaches considered

1. **Single flowing page (chosen).** One page: hero → code input → colour detail → palette gallery → footer. Scroll is the flow; no routing or state machine. Fastest to use and cleanest to build. Trade-off: all content is on one long page.
2. **Three-screen guided wizard.** Separate screens for code entry, colour verification and palette selection. Better first-time guidance, but more clicks and more screens to maintain; conflicts with "clean and instant".
3. **Brand studio dashboard.** Sidebar, saved palettes, exports, history. Powerful but requires persistence and accounts — overkill for the first version.

Approach 1 was picked because the user asked for an instantly understandable, clean website. Long page is acceptable; friction is not.

## How it will be built (decided here)

- **Scaffold:** Vite + React + TypeScript, Tailwind CSS via `@tailwindcss/vite`. Minimal dependencies: React, React DOM, Vite, Tailwind plugin, TypeScript, `@types/*`. Icons as small inline SVGs rather than an icon package.
- **Typography (my call):** `Instrument Sans` for UI and `Instrument Serif` for the editorial hero headline, both from Google Fonts, with `system-ui` only as fallback. This avoids the usual Inter/gradient AI-template feel while staying very legible. Loaded once in `index.html` with preconnect.
- **Colour engine (my call):** dependency-free TypeScript utilities in `src/lib/color.ts` for parse/format/convert (HEX 3/6, `rgb()`, `hsl()` → RGB, HEX, HSL, CMYK) and harmony generation by hue rotation in HSL. Elementary contrast ratio against white/black for readability hints.
- **Contrast (builder's call):** contrast is shown and honoured at presentation level — each swatch auto-picks the black/white foreground that passes ≥4.5:1 where possible, and low-contrast pairings get a small hint. Hue families are not filtered by contrast; otherwise most harmonies would collapse.
- **Neutral inputs (builder's call):** for `S < 8%` (black, white, greys) hue rotation gives no variety, so the generator falls back to a lightness ramp (near-white → near-black) for all five families, then applies the same use-case shaping. A brand using black or white still gets useful palettes.
- **Palette families:** Monochromatic, Analogous, Complementary, Split-complementary, Triadic — 5 swatches each.
- **Use-case tuning (builder's call):** one pipeline, three presentations. `color.ts` generates five families × five swatches in HSL; `paletteRules.ts` shapes each tab on the same `PaletteFamily` data shape — Logo: three strong high-contrast swatches + two neutral supporters; Website: base + accent + two tints + one shade (UI-token friendly); Print: the same five hues shown CMYK-first with an ink-count note. No three separate generators. Each tab shows all five families (25 cards) unless visual density demands a curated subset.
- **CMYK values (user approved option a):** informational reference only. Simple RGB→CMYK conversion, clearly labelled as approximate, with a note that final print output uses the original brand code/standard. No ICC profiles, no colour library.
- **Sections/components:** `Header` (glass nav, minimal links), `Hero` (headline, subcopy), `ColorInput` (code field, Apply/Enter, inline validation, live colour chip), `ColorDetail` (large colour card, HEX/RGB/HSL/CMYK with copy buttons, contrast hints), `PaletteGallery` (Logo/Website/Print tabs, family cards, swatch copy + copy-all), `Footer`.
- **Visual language:** off-white canvas with a soft, low-saturation colour wash derived from the selected colour; frosted cards with `bg-white/60`, `backdrop-blur-xl`, `border-white/70`, subtle `shadow-[...]`; rounded-2xl/3xl; restrained type scale; thin dividers; one accent colour taken from the user's colour. No gradients on buttons, no neon glows, no emoji.
- **Interaction:** prefilled example code (`#4F46E5`) so the page is never empty; invalid input shows a calm inline error and keeps the last valid colour; copy actions show brief "Copied" feedback; all controls keyboard accessible with visible focus rings and `aria-label`s on icon buttons.
- **File layout:** `index.html`, `package.json`, `vite.config.ts`, `tsconfig*.json`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/lib/color.ts`, `src/data/paletteRules.ts`, `src/components/*.tsx`.
- **Verification:** `npm.cmd run build` must pass; manually check that entering a code renders the identical colour, all formats agree, invalid input is handled, each use-case tab changes results, and copy works. Add small unit checks for the colour conversion functions if the chosen test runner is trivial to wire up.

## Left to the builder

- Exact Tailwind v4 setup details and spacing values.
- Whether each use-case tab shows all five families or a curated subset.
- Small copy wording, micro-animations and precise breakpoints.
- Choice of a zero-config test runner for colour utilities, if any.
