import { useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import ColorDetail from './components/ColorDetail'
import ColorInput from './components/ColorInput'
import Footer from './components/Footer'
import Header from './components/Header'
import Hero from './components/Hero'
import ImagePalette from './components/ImagePalette'
import PaletteGallery from './components/PaletteGallery'
import type { UseCase } from './data/paletteRules'
import { parseColorCode, rgbToHex, rgbToHsl, type RGB } from './lib/color'

const INITIAL_CODE = '#4F46E5'

export default function App() {
  const [input, setInput] = useState(INITIAL_CODE)
  const [color, setColor] = useState<RGB>(parseColorCode(INITIAL_CODE)!.rgb)
  const [useCase, setUseCase] = useState<UseCase>('website')

  const parsed = parseColorCode(input)
  const preview = parsed?.rgb ?? color
  const error =
    input.trim() && !parsed
      ? 'That code does not look right. Try #4F46E5 or rgb(79, 70, 229).'
      : null

  return (
    <div
      id="top"
      className="min-h-screen font-sans"
      style={{
        background: `radial-gradient(1200px 600px at 50% -10%, rgba(${color.r}, ${color.g}, ${color.b}, 0.09), transparent 70%), #FAFAF8`,
      }}
    >
      <Analytics />
      <Header accent={color} />
      <main>
        <Hero />
        <ImagePalette
          onSelect={(rgb) => {
            setInput(rgbToHex(rgb))
            setColor(rgb)
          }}
        />
        <div className="px-4 sm:px-6">
          <ColorInput
            value={input}
            onChange={setInput}
            onApply={() => {
              if (parsed) setColor(parsed.rgb)
            }}
            onPick={(hex) => {
              setInput(hex)
              setColor(parseColorCode(hex)!.rgb)
            }}
            preview={preview}
            error={error}
          />
        </div>
        <ColorDetail color={color} />
        <PaletteGallery hsl={rgbToHsl(color)} useCase={useCase} onUseCaseChange={setUseCase} />
      </main>
      <Footer />
    </div>
  )
}
