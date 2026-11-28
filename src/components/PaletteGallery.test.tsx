// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PaletteGallery from './PaletteGallery'

vi.mock('../lib/clipboard', () => ({ copyText: vi.fn().mockResolvedValue(true) }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const base = { h: 0, s: 100, l: 50 }

describe('PaletteGallery', () => {
  it('shows copied feedback after copying a swatch', async () => {
    render(<PaletteGallery hsl={base} useCase="website" onUseCaseChange={() => {}} />)

    const button = screen.getAllByRole('button', { name: /Copy Base/ })[0]
    fireEvent.click(button)

    await waitFor(() => expect(button.textContent).toContain('Copied'))
  })

  it('shows copied feedback after copying a whole palette', async () => {
    render(<PaletteGallery hsl={base} useCase="website" onUseCaseChange={() => {}} />)

    const button = screen.getAllByRole('button', { name: 'Copy palette' })[0]
    fireEvent.click(button)

    await waitFor(() => expect(button.textContent).toContain('Copied'))
  })
})
