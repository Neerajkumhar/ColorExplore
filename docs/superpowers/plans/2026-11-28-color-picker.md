# Colour Picker Circle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the colour chip in the code card a real circular colour picker that stays in sync with the typed code and commits the chosen colour everywhere.

**Architecture:** `ColorInput` gains one callback prop; `App` owns the shared state and updates both the text field and committed colour in one handler. Native `<input type="color">` supplies the picker UI, so there is no new dependency or custom wheel.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Vitest + Testing Library (already installed), jsdom.

**Spec:** `docs/superpowers/specs/2026-11-28-color-picker-design.md`

## Global Constraints

- React + Tailwind CSS only; no UI library, no colour library, no new runtime dependency.
- Keep the existing glass-card visual language and Instrument fonts.
- The code field keeps its current validation and Apply behaviour for typed input.
- Picking a colour commits it immediately and writes its uppercase HEX into the code field.
- Node v26; use `npm.cmd` on this machine.

## Review Focus

- Picker emits lowercase `#aabbcc` → stored text is uppercase `#AABBCC`; → Task 1 test.
- Picking a colour while the code field shows an error → error clears and the page shows the picked colour; → Task 1 test plus manual check.
- Keyboard/screen-reader access → the circle is a labelled native control, not a decorative span; → Task 1 manual check.
- Typed-code Apply flow still works exactly as before; → Task 1 manual check.

---

### Task 1: Clickable circle wired to shared colour state

**Files:**
- Modify: `src/components/ColorInput.tsx`
- Create: `src/components/ColorInput.test.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `RGB`, `rgbToHex`, `parseColorCode` from `src/lib/color.ts`.
- Produces: `ColorInput` props now include `onPick: (hex: string) => void` in addition to the existing `value`, `onChange`, `onApply`, `preview`, `error`.

- [ ] **Step 1: Write the failing test**

`src/components/ColorInput.test.tsx` with `// @vitest-environment jsdom`:
- `reports a picked colour as uppercase hex`: render `ColorInput` with `onPick = vi.fn()`; `fireEvent.change(screen.getByLabelText('Choose colour visually'), { target: { value: '#aabbcc' } })`; expect `onPick` called with `'#AABBCC'` (the component normalises the native lowercase value).

- [ ] **Step 2: Run tests to verify it fails**

Run: `npm.cmd test`
Expected: FAIL — label "Choose colour visually" not found.

- [ ] **Step 3: Implement the circle and the App handler**

In `ColorInput`, replace the decorative `span` with a circular `<input type="color">` labelled "Choose colour visually", value `hex.toLowerCase()`, and `onChange={(event) => onPick(rgbToHex(parseColorCode(event.target.value)!.rgb))}`. Use Tailwind arbitrary variants so the native swatch itself is round and borderless (`[&::-webkit-color-swatch]:rounded-full`, `[&::-webkit-color-swatch]:border-0`, `[&::-moz-color-swatch]:rounded-full`, `[&::-moz-color-swatch]:border-0`), with `rounded-full`, `h-7 w-7`, `cursor-pointer`, `appearance-none` and a visible focus ring on the input.

In `App`, add `onPick={(hex) => { setInput(hex); setColor(parseColorCode(hex)!.rgb) }}`. Keep the existing `onApply` for typed codes. Import `rgbToHex` if not already present.

- [ ] **Step 4: Run tests and build**

Run: `npm.cmd test` → all tests PASS.
Run: `npm.cmd run build` → PASS.

- [ ] **Step 5: Manual check**

Start `npm.cmd run dev`, then verify: the chip is a circle, clicking it opens the native picker, choosing a colour fills the code field with uppercase HEX and immediately updates the detail card, background and palettes; typing an invalid code still shows the inline error; typing a valid code and pressing Apply still works; Tab reaches the circle and shows a focus ring.

- [ ] **Step 6: Commit**

```bash
git add src/components/ColorInput.tsx src/components/ColorInput.test.tsx src/App.tsx docs/superpowers/specs/2026-11-28-color-picker-design.md docs/superpowers/plans/2026-11-28-color-picker.md
git commit -m "feat: add custom colour picker circle"
```

## Self-Review Notes

- Spec coverage: native picker circle (implementation), sync with code field (App handler), immediate commit (App handler), no new dependency (native input), unchanged typed-code flow (existing code untouched), accessibility (labelled native input + focus ring).
- Review Focus cases are pinned by the jsdom test or the manual check in Step 5.
