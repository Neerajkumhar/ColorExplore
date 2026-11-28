export default function Footer() {
  return (
    <footer className="border-t border-black/5 px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 text-[12px] text-neutral-500 sm:flex-row sm:items-center">
        <p className="font-semibold tracking-tight text-neutral-800">ColorExplore</p>
        <p className="max-w-xl leading-relaxed">
          The code is the source of truth. Use it exactly in every file and every print; CMYK values here are a reference, not a press standard.
        </p>
      </div>
    </footer>
  )
}
