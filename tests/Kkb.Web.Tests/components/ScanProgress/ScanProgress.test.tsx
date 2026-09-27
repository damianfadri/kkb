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

  it('shows a step with a three-row receipt and lens', () => {
    const view = render(<ScanProgress />)
    expect(screen.getByRole('status').textContent).toBeTruthy()
    expect(view.container.querySelectorAll('.scan-row')).toHaveLength(3)
    expect(
      view.container.querySelector('.scan-magnifier'),
    ).toBeInTheDocument()
  })

  it('changes the step on the interval without repeating itself', () => {
    render(<ScanProgress />)
    let previous = screen.getByRole('status').textContent
    for (let index = 0; index < 10; index++) {
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      const next = screen.getByRole('status').textContent
      expect(next).not.toBe(previous)
      previous = next
    }
  })
})
