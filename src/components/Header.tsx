import type { RGB } from '../lib/color'

export default function Header({ accent }: { accent: RGB }) {
  return (
    <header className="sticky top-0 z-30 px-4 pt-4 sm:px-6">
      <nav
        aria-label="Main navigation"
        className="glass-card mx-auto flex max-w-6xl items-center justify-between rounded-full px-5 py-3 sm:px-7"
      >
        <a href="#top" className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight">
          <span
            aria-hidden="true"
            className="h-4 w-4 rounded-full border border-black/10 shadow-sm"
            style={{ backgroundColor: `rgb(${accent.r}, ${accent.g}, ${accent.b})` }}
          />
          ColorExplore
        </a>
        <div className="flex items-center gap-5 text-[13px] font-medium text-neutral-600 sm:gap-8">
          <a
            className="rounded-md transition-colors hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30"
            href="#how-it-works"
          >
            How it works
          </a>
          <a
            className="rounded-md transition-colors hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30"
            href="#palettes"
          >
            Palettes
          </a>
        </div>
      </nav>
    </header>
  )
}
