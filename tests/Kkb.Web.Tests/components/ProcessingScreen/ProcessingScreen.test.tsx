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
import ProcessingScreen from '@src/components/ProcessingScreen/ProcessingScreen'

describe('ProcessingScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts on the first step with the file name', () => {
    render(<ProcessingScreen fileName="lunch.jpg" />)
    expect(screen.getByText('Uploading your receipt')).toBeInTheDocument()
    expect(screen.getByText('lunch.jpg')).toBeInTheDocument()
  })

  it('cycles to the next step every two seconds', () => {
    render(<ProcessingScreen fileName="lunch.jpg" />)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('Sharpening the photo')).toBeInTheDocument()
  })

  it('wraps around after the last step', () => {
    render(<ProcessingScreen fileName="lunch.jpg" />)
    act(() => {
      vi.advanceTimersByTime(7 * 2000)
    })
    expect(screen.getByText('Uploading your receipt')).toBeInTheDocument()
  })
})
