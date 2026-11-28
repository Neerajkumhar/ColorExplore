# Color picker circle — short design

Date: 2026-11-28

## Intent

Let a brand choose a custom colour directly from a circular colour swatch instead of typing a code. The chosen colour must become the same committed colour used everywhere on the page, and its HEX must appear in the code field so the two inputs never disagree.

## Goals

- Clickable circle beside the code field opens the browser's native colour picker.
- Choosing a colour updates the code field, the detail card, the background wash and the palettes immediately.
- Keyboard and screen-reader users can operate the picker.
- Visual style stays identical to the current clean glass card.

## Non-goals

- No custom saturation square / hue wheel drawn in React.
- No new colour library or runtime dependency.
- No change to the code-field validation or Apply behaviour for typed codes.

## Approaches considered

1. **Native `<input type="color">` styled as a circle (chosen).** Reliable, zero dependencies, platform-native picker, tiny code change. Trade-off: the picker popup looks different per browser/OS.
2. **Custom React colour wheel.** Full control over the popup and consistent across browsers, but a large amount of state, pointer maths and accessibility work; would make the page feel like a tool rather than a calm brand site.
3. **Preset colour circle only.** A ring of fixed swatches. Simple, but it is not a custom colour picker.

## How

- `ColorInput` gains an `onPick: (hex: string) => void` prop. Its small preview chip becomes a `<label>`-wrapped `<input type="color">` rendered as a circle (`rounded-full`, same border/shadow), with an `aria-label` of "Choose colour visually".
- `App` implements `onPick`: set `input` to the uppercase HEX and set `color` to the parsed value in one handler. Typed codes keep the existing Apply flow unchanged.
- The native picker emits lowercase `#rrggbb`; normalise with `rgbToHex(parseColorCode(hex)!.rgb)` before storing.
- Tests: extend `PaletteGallery`-style jsdom coverage with a focused `ColorInput` test that fires a change on the colour input and asserts `onPick` receives an uppercase HEX.
- Files: `src/components/ColorInput.tsx`, `src/components/ColorInput.test.tsx` (new), `src/App.tsx`.

## Left to the builder

- Exact circle size and ring styling to match the existing chip.
- Whether the circle sits before or after the text field (builder's call: before, so it reads as the primary control).
