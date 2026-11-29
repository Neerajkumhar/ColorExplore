// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./components/ImagePalette', () => ({
  default: ({ onSelect }: { onSelect: (rgb: { r: number; g: number; b: number }) => void }) => (
    <button type="button" onClick={() => onSelect({ r: 1, g: 2, b: 3 })}>Fake extract</button>
  ),
}))

afterEach(cleanup)

describe('App colour picker', () => {
  it('writes the picked colour into the code field and commits it everywhere', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Choose colour visually'), {
      target: { value: '#aabbcc' },
    })

    expect((screen.getByLabelText('Colour code') as HTMLInputElement).value).toBe('#AABBCC')
    expect(screen.getAllByText('#AABBCC').length).toBeGreaterThan(0)
  })

  it('clears an inline error when a colour is picked', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Colour code'), { target: { value: '#zzz' } })
    expect(screen.getByRole('alert')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Choose colour visually'), {
      target: { value: '#aabbcc' },
    })

    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('commits an extracted colour everywhere', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Fake extract' }))
    expect((screen.getByLabelText('Colour code') as HTMLInputElement).value).toBe('#010203')
    expect(screen.getAllByText('#010203').length).toBeGreaterThan(0)
  })
})
