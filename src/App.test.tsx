// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'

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
})
