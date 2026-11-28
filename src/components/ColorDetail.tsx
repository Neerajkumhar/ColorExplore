import { useEffect, useRef, useState } from 'react'
import { copyText } from '../lib/clipboard'
import {
  formatColorCodes,
  readableForeground,
  type ColorCodes,
  type RGB,
} from '../lib/color'

type CodeKey = keyof ColorCodes

const ROWS: { key: CodeKey; label: string }[] = [
  { key: 'hex', label: 'HEX' },
  { key: 'rgb', label: 'RGB' },
  { key: 'hsl', label: 'HSL' },
  { key: 'cmyk', label: 'CMYK (approx.)' },
]

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="h-4 w-4">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </svg>
  )
}

export default function ColorDetail({ color }: { color: RGB }) {
  const codes = formatColorCodes(color)
  const foreground = readableForeground(color)
  const [copied, setCopied] = useState<CodeKey | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  async function handleCopy(key: CodeKey) {
    const ok = await copyText(codes[key])
    if (!ok) return
    setCopied(key)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), 1500)
  }

  return (
    <section id="how-it-works" className="mx-auto mt-16 max-w-5xl scroll-mt-28 px-4 sm:px-6">
      <div className="mb-5 flex items-end justify-between gap-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">Exact match</p>
          <h2 className="mt-2 font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
            The colour you paid for.
          </h2>
        </div>
        <p className="hidden max-w-xs text-right text-[13px] leading-relaxed text-neutral-500 sm:block">
          Every format below describes this one colour. Copy whichever your team needs.
        </p>
      </div>

      <div className="glass-card grid overflow-hidden md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div
          className="flex min-h-56 flex-col justify-between p-7 sm:p-9"
          style={{
            backgroundColor: `rgb(${color.r}, ${color.g}, ${color.b})`,
            color: foreground,
          }}
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-70">
            Your brand colour
          </span>
          <span className="font-serif text-4xl tracking-tight sm:text-5xl">{codes.hex}</span>
        </div>

        <div className="divide-y divide-black/5 px-6 py-3 sm:px-8">
          {ROWS.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                  {label}
                </p>
                <p className="mt-1 truncate font-medium tracking-tight text-neutral-900" title={codes[key]}>
                  {codes[key]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(key)}
                aria-label={`Copy ${label}`}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-black/10 bg-white/70 px-3 py-2 text-[12px] font-semibold text-neutral-700 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30"
              >
                <CopyIcon />
                {copied === key ? 'Copied' : 'Copy'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
