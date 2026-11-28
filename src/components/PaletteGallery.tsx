import { useEffect, useRef, useState } from 'react'
import { buildPaletteFamily, HARMONIES, type UseCase } from '../data/paletteRules'
import { copyText } from '../lib/clipboard'
import type { HSL } from '../lib/color'

type PaletteGalleryProps = {
  hsl: HSL
  useCase: UseCase
  onUseCaseChange: (useCase: UseCase) => void
}

const TABS: { id: UseCase; label: string; hint: string }[] = [
  { id: 'logo', label: 'Logo', hint: 'Few colours, strong contrast' },
  { id: 'website', label: 'Website', hint: 'Base, accent and UI shades' },
  { id: 'print', label: 'Print', hint: 'CMYK reference, fewer inks' },
]

export default function PaletteGallery({ hsl, useCase, onUseCaseChange }: PaletteGalleryProps) {
  const families = HARMONIES.map((harmony) => buildPaletteFamily(harmony, hsl, useCase))
  const [copied, setCopied] = useState<{ swatch?: string; palette?: string }>({})
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  async function handleCopy(key: string, value: string, field: 'swatch' | 'palette') {
    const ok = await copyText(value)
    if (!ok) return
    setCopied({ [field]: key })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied({}), 1500)
  }

  return (
    <section id="palettes" className="mx-auto mt-24 max-w-6xl scroll-mt-28 px-4 pb-28 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Built around your colour
          </p>
          <h2 className="mt-2 font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
            Palettes for whatever you make.
          </h2>
        </div>
        <p className="max-w-sm text-[13px] leading-relaxed text-neutral-500">
          {TABS.find((tab) => tab.id === useCase)?.hint}. Click any colour to copy its code.
        </p>
      </div>

      <div role="tablist" aria-label="Palette use case" className="mb-8 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={useCase === tab.id}
            onClick={() => onUseCaseChange(tab.id)}
            className={`rounded-full px-5 py-2.5 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30 focus-visible:ring-offset-2 ${
              useCase === tab.id
                ? 'bg-neutral-950 text-white'
                : 'border border-black/10 bg-white/60 text-neutral-600 hover:bg-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {families.map((family) => (
          <article key={family.id} className="glass-card flex flex-col p-5 sm:p-6">
            <div className="mb-5">
              <h3 className="text-[16px] font-semibold tracking-tight text-neutral-950">{family.name}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-neutral-500">{family.description}</p>
            </div>

            <div className="flex h-20 overflow-hidden rounded-xl border border-black/5">
              {family.swatches.map((swatch) => (
                <div
                  key={swatch.name}
                  className="flex-1"
                  style={{ backgroundColor: swatch.codes.hex }}
                  title={`${swatch.name} ${swatch.codes.hex}`}
                />
              ))}
            </div>

            <div className="mt-4 flex-1 divide-y divide-black/5">
              {family.swatches.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  onClick={() => handleCopy(`${family.id}-${swatch.name}`, swatch.codes.hex, 'swatch')}
                  aria-label={`Copy ${swatch.name} ${swatch.codes.hex}`}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20"
                >
                  <span className="text-[12px] text-neutral-500">{swatch.name}</span>
                  <span className="font-medium tracking-tight text-neutral-800">
                    {copied.swatch === `${family.id}-${swatch.name}` ? 'Copied' : swatch.codes.hex}
                  </span>
                </button>
              ))}
            </div>

            {useCase === 'print' && family.swatches[0].note && (
              <p className="mt-3 text-[11px] leading-relaxed text-neutral-500">{family.swatches[0].note}</p>
            )}

            <button
              type="button"
              onClick={() =>
                handleCopy(
                  family.id,
                  family.swatches.map((swatch) => swatch.codes.hex).join(', '),
                  'palette',
                )
              }
              className="mt-5 w-full rounded-xl border border-black/10 bg-white/70 py-2.5 text-[12px] font-semibold text-neutral-700 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30"
            >
              {copied.palette === family.id ? 'Copied' : 'Copy palette'}
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
