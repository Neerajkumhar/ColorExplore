const linkClass =
  'rounded-sm font-medium text-neutral-700 underline decoration-black/20 underline-offset-4 transition hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30'

export default function Footer() {
  return (
    <footer className="border-t border-black/5 px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-semibold tracking-tight text-neutral-800">ColorExplore</p>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-neutral-500">
            The code is the source of truth. Use it exactly in every file and every print; CMYK values here are a reference, not a press standard.
          </p>
        </div>

        <div className="flex flex-col gap-1 text-[12px] text-neutral-500 sm:text-right">
          <p>
            Made by{' '}
            <a
              href="https://neerajkumhar.site"
              target="_blank"
              rel="noreferrer noopener"
              className={linkClass}
            >
              Neeraj Kumhar
            </a>
          </p>
          <p>
            Copyright ©{' '}
            <a
              href="https://visuark.vercel.app"
              target="_blank"
              rel="noreferrer noopener"
              className={linkClass}
            >
              @visuark
            </a>
            . All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
