import { useCallback, useEffect, useRef, useState } from 'react'
import type { RGB } from '../lib/color'
import { extractPaletteFromFile, type ExtractedColor } from '../lib/imagePalette'

type ImagePaletteProps = {
  onSelect: (rgb: RGB) => void
}

export default function ImagePalette({ onSelect }: ImagePaletteProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const onSelectRef = useRef(onSelect)
  const busyRef = useRef(false)
  const [colors, setColors] = useState<ExtractedColor[]>([])
  const [fileName, setFileName] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const run = useCallback(async (file: File) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      const found = await extractPaletteFromFile(file)
      setColors(found)
      setFileName(file.name)
      setPreviewUrl(URL.createObjectURL(file))
      if (found.length > 0) onSelectRef.current(found[0].rgb)
    } catch (cause) {
      setColors([])
      setFileName(null)
      setPreviewUrl(null)
      setError(
        cause instanceof Error
          ? cause.message
          : 'That image could not be opened. Try another file.',
      )
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            event.preventDefault()
            void run(file)
            return
          }
        }
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [run])

  return (
    <section aria-labelledby="image-palette-heading" className="mx-auto max-w-2xl px-4 sm:px-6">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          const file = event.dataTransfer.files[0]
          if (file) void run(file)
        }}
        className={`glass-card px-6 py-7 transition sm:px-9 sm:py-8 ${dragging ? 'border-neutral-900/30' : ''}`}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
          Another way in
        </p>
        <h2 id="image-palette-heading" className="mt-2 font-serif text-3xl tracking-tight text-neutral-950">
          Start with your logo.
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-neutral-500">
          Paste an image with Ctrl+V or drag it here. We will pull its colours out, right here in your browser.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          id="image-file"
          aria-label="Image file"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void run(file)
            event.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="mt-5 rounded-2xl border border-black/10 bg-white/70 px-6 py-3 text-[13px] font-semibold text-neutral-800 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30 focus-visible:ring-offset-2 disabled:opacity-60"
        >
          Browse image
        </button>
        {busy && (
          <p aria-live="polite" className="mt-3 text-[12px] text-neutral-500">
            Reading image…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-red-700">
            {error}
          </p>
        )}

        {colors.length > 0 && (
          <div className="mt-6 flex flex-col gap-5 border-t border-black/5 pt-6 sm:flex-row sm:items-start">
            {previewUrl && fileName && (
              <img
                src={previewUrl}
                alt={`Preview of ${fileName}`}
                className="h-20 w-20 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1"
              />
            )}
            <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3">
              {colors.map((color) => (
                <button
                  key={color.hex}
                  type="button"
                  onClick={() => onSelect(color.rgb)}
                  aria-label={`Use ${color.hex} as brand colour`}
                  className="flex items-center gap-2 rounded-xl border border-black/5 bg-white/70 p-2 text-left transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30"
                >
                  <span
                    aria-hidden="true"
                    className="h-9 w-9 shrink-0 rounded-lg border border-black/10"
                    style={{ backgroundColor: color.hex }}
                  />
                  <span className="min-w-0">
                    <span className="block text-[12px] font-semibold tracking-tight text-neutral-900">{color.hex}</span>
                    <span className="block text-[11px] text-neutral-500">{color.share}%</span>
                    <span className="block text-[11px] font-semibold text-neutral-700">Use</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
