// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extractPaletteFromFile } from '../lib/imagePalette'
import ImagePalette from './ImagePalette'

vi.mock('../lib/imagePalette', () => ({ extractPaletteFromFile: vi.fn() }))

const extracted = [{ rgb: { r: 11, g: 95, b: 255 }, hex: '#0B5FFF', share: 64 }]

beforeEach(() => {
  vi.mocked(extractPaletteFromFile).mockReset()
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:preview'), revokeObjectURL: vi.fn() })
})
afterEach(cleanup)

describe('ImagePalette', () => {
  it('renders the browse control and paste hint', () => {
    render(<ImagePalette onSelect={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Browse image' })).toBeTruthy()
    expect(screen.getByText(/Paste an image with Ctrl\+V/)).toBeTruthy()
  })

  it('analyses an uploaded file and reports the dominant colour', async () => {
    vi.mocked(extractPaletteFromFile).mockResolvedValue(extracted)
    const onSelect = vi.fn()
    render(<ImagePalette onSelect={onSelect} />)

    fireEvent.change(screen.getByLabelText('Image file'), {
      target: { files: [new File(['x'], 'logo.png', { type: 'image/png' })] },
    })

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(extracted[0].rgb))
    expect(screen.getByText('#0B5FFF')).toBeTruthy()
    expect(screen.getByText('64%')).toBeTruthy()
  })

  it('shows an inline error when extraction fails', async () => {
    vi.mocked(extractPaletteFromFile).mockRejectedValue(new Error('That image is too large. Try one under 10 MB.'))
    render(<ImagePalette onSelect={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Image file'), {
      target: { files: [new File(['x'], 'big.png', { type: 'image/png' })] },
    })

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText(/too large/)).toBeTruthy()
  })

  it('ignores a paste made inside a text input', () => {
    const onSelect = vi.fn()
    render(<><input aria-label="Colour code" /><ImagePalette onSelect={onSelect} /></>)

    fireEvent.paste(screen.getByLabelText('Colour code'), {
      clipboardData: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => new File(['x'], 'x.png') }] },
    })

    expect(extractPaletteFromFile).not.toHaveBeenCalled()
  })
})
