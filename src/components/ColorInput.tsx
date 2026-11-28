import type { RGB } from '../lib/color'
import { parseColorCode, rgbToHex } from '../lib/color'

type ColorInputProps = {
  value: string
  onChange: (value: string) => void
  onApply: () => void
  onPick: (hex: string) => void
  preview: RGB
  error: string | null
}

export default function ColorInput({ value, onChange, onApply, onPick, preview, error }: ColorInputProps) {
  const hex = rgbToHex(preview)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onApply()
      }}
      className="glass-card mx-auto max-w-2xl px-6 py-7 sm:px-9 sm:py-8"
    >
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <label htmlFor="colour-code" className="text-[14px] font-semibold text-neutral-900">
          Your brand colour code
        </label>
        <span className="hidden text-[12px] text-neutral-500 sm:block">HEX · RGB · HSL</span>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <input
            id="colour-code"
            aria-label="Colour code"
            aria-invalid={error !== null}
            aria-describedby={error ? 'colour-code-error' : undefined}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="#4F46E5"
            autoComplete="off"
            spellCheck={false}
            className={`w-full rounded-2xl border bg-white/80 px-5 py-4 text-[17px] font-medium tracking-wide text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-white/70 ${
              error ? 'border-red-300 focus:ring-red-300/60' : 'border-black/10 focus:ring-neutral-900/20'
            }`}
          />
          <label className="absolute right-4 top-1/2 h-7 w-7 -translate-y-1/2 cursor-pointer">
            <input
              type="color"
              aria-label="Choose colour visually"
              value={hex.toLowerCase()}
              onChange={(event) => onPick(rgbToHex(parseColorCode(event.target.value)!.rgb))}
              className="h-7 w-7 cursor-pointer appearance-none rounded-full border border-black/10 bg-transparent p-0 shadow-inner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 focus-visible:ring-offset-2 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0"
            />
          </label>
        </div>

        <button
          type="submit"
          className="rounded-2xl bg-neutral-950 px-7 py-4 text-[14px] font-semibold text-white transition hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 focus-visible:ring-offset-2"
        >
          Apply colour
        </button>
      </div>

      {error ? (
        <p id="colour-code-error" role="alert" className="mt-3 text-[13px] text-red-700">
          {error}
        </p>
      ) : (
        <p className="mt-3 text-[13px] text-neutral-500">
          Showing <span className="font-semibold text-neutral-800">{hex}</span> — the code you entered, exactly.
        </p>
      )}
    </form>
  )
}
