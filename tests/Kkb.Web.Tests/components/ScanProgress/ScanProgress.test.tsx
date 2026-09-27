import { act } from 'react'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { render, screen } from '@testing-library/react'
import ScanProgress from '@src/components/ScanProgress/ScanProgress'

describe('ScanProgress', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts on the first step with a three-row receipt and lens', () => {
    const view = render(<ScanProgress />)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Uploading your receipt',
    )
    expect(view.container.querySelectorAll('.scan-row')).toHaveLength(3)
    expect(
      view.container.querySelector('.scan-magnifier'),
    ).toBeInTheDocument()
  })

  it('cycles to the next step', () => {
    render(<ScanProgress />)
    act(() => {
      vi.advanceTimersByTime(1600)
    })
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sharpening the photo',
    )
  })

  it('wraps around after the last step', () => {
    render(<ScanProgress />)
    act(() => {
      vi.advanceTimersByTime(7 * 1600)
    })
    expect(screen.getByRole('status')).toHaveTextContent(
      'Uploading your receipt',
    )
  })
})
