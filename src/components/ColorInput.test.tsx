// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ColorInput from './ColorInput'

const baseProps = {
  value: '#4F46E5',
  onChange: () => {},
  onApply: () => {},
  preview: { r: 79, g: 70, b: 229 },
  error: null,
}

describe('ColorInput', () => {
  it('reports a picked colour as uppercase hex', () => {
    const onPick = vi.fn()
    render(<ColorInput {...baseProps} onPick={onPick} />)

    fireEvent.change(screen.getByLabelText('Choose colour visually'), {
      target: { value: '#aabbcc' },
    })

    expect(onPick).toHaveBeenCalledWith('#AABBCC')
  })
})
