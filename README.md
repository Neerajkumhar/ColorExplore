# ColorExplore

One colour. Everywhere.

ColorExplore is a small, client-side website for brand teams. Enter a brand colour code and instantly see the exact same colour in HEX, RGB, HSL and approximate CMYK, plus harmony palettes shaped for a logo, a website and print.

Made by [Neeraj Kumhar](https://neerajkumhar.site). Copyright © [Visuark](https://visuark.vercel.app). All rights reserved.

## What it does

- Paste, drag or upload a **logo or brand screenshot** and get its real colours with HEX codes and coverage share; click any colour to use it everywhere.
- Accepts **HEX** (3 or 6 digit), **RGB** and **HSL** colour codes, with whitespace and case tolerance.
- Shows the exact committed colour in **HEX / RGB / HSL / CMYK** with one-click copy. CMYK is an informational RGB conversion, not a press standard.
- Lets you pick a colour visually from the circular picker; the code field and every palette stay in sync.
- Generates five harmony families (complementary, analogous, triadic, split-complementary and neutral ramp) with Logo, Website and Print variants.
- Keeps the last valid colour on screen and shows an inline error for malformed input.

No backend, accounts or saved palettes. Image analysis happens in the browser — nothing is uploaded.

## Prerequisites

- Node.js 20.19+ or 22.12+ (developed on Node v26.13.1)
- npm 11.20.0 (or a compatible version)

## Quickstart

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

On Windows PowerShell, if `npm` is blocked by execution policy, use `npm.cmd` in place of `npm` in every command below.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check with TypeScript and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the Vitest suite once |

## Project structure

```
src/
  App.tsx                  shared colour state and page composition
  components/
    Header.tsx             sticky glass navigation
    Hero.tsx               hero copy
    ColorInput.tsx         code field, validation display and circular colour picker
    ImagePalette.tsx       paste/drop/upload input and extracted colour swatches
    ColorDetail.tsx        exact colour codes and copy buttons
    PaletteGallery.tsx     use-case tabs and harmony palette cards
    Footer.tsx             credits and copyright notice
  data/paletteRules.ts     harmony families and use-case shaping
  lib/color.ts             parsing, conversion and contrast helpers
  lib/imagePalette.ts      image decoding and pixel colour extraction
  lib/clipboard.ts         clipboard write with legacy fallback
```

## Design and planning notes

- [Design spec](docs/superpowers/specs/2026-11-28-color-explore-design.md)
- [Colour picker design](docs/superpowers/specs/2026-11-28-color-picker-design.md)
- [Image palette design](docs/superpowers/specs/2026-11-29-image-palette-design.md)
- [Implementation plans](docs/superpowers/plans/)

## License

Proprietary. Copyright © [Visuark](https://visuark.vercel.app). This software is not licensed for use by anyone other than Visuark without prior written permission. See [LICENSE](LICENSE) for the full notice.

## Contact

- Visuark: https://visuark.vercel.app
- Maker: [Neeraj Kumhar](https://neerajkumhar.site)
