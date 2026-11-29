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

  it('ignores a new image while a previous one is still being read', async () => {
    let resolveFirst!: (value: typeof extracted) => void
    const first = new Promise<typeof extracted>((resolve) => { resolveFirst = resolve })
    const later = [{ rgb: { r: 9, g: 9, b: 9 }, hex: '#090909', share: 100 }]
    vi.mocked(extractPaletteFromFile).mockReturnValueOnce(first).mockResolvedValueOnce(later)
    const onSelect = vi.fn()
    render(<ImagePalette onSelect={onSelect} />)

    const input = screen.getByLabelText('Image file')
    fireEvent.change(input, { target: { files: [new File(['a'], 'first.png', { type: 'image/png' })] } })
    fireEvent.change(input, { target: { files: [new File(['b'], 'second.png', { type: 'image/png' })] } })

    expect(extractPaletteFromFile).toHaveBeenCalledTimes(1)

    resolveFirst(extracted)
    await waitFor(() => expect(onSelect).toHaveBeenCalledTimes(1))
    expect(onSelect).toHaveBeenCalledWith(extracted[0].rgb)
  })

  it('analyses a dropped image', async () => {
    vi.mocked(extractPaletteFromFile).mockResolvedValue(extracted)
    const onSelect = vi.fn()
    render(<ImagePalette onSelect={onSelect} />)
    const zone = screen.getByText('Start with your logo.').parentElement!

    fireEvent.drop(zone, { dataTransfer: { files: [new File(['x'], 'logo.png', { type: 'image/png' })] } })

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(extracted[0].rgb))
  })

  it('analyses an image pasted outside a text field', async () => {
    vi.mocked(extractPaletteFromFile).mockResolvedValue(extracted)
    const onSelect = vi.fn()
    render(<ImagePalette onSelect={onSelect} />)

    fireEvent.paste(document.body, {
      clipboardData: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => new File(['x'], 'logo.png') }] },
    })

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(extracted[0].rgb))
  })

  it('keeps the committed colour when a later image fails', async () => {
    vi.mocked(extractPaletteFromFile)
      .mockResolvedValueOnce(extracted)
      .mockRejectedValueOnce(new Error('That image is too large. Try one under 10 MB.'))
    const onSelect = vi.fn()
    render(<ImagePalette onSelect={onSelect} />)
    const input = screen.getByLabelText('Image file')

    fireEvent.change(input, { target: { files: [new File(['a'], 'good.png', { type: 'image/png' })] } })
    await waitFor(() => expect(onSelect).toHaveBeenCalledTimes(1))

    fireEvent.change(input, { target: { files: [new File(['b'], 'big.png', { type: 'image/png' })] } })
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith(extracted[0].rgb)
  })
})
