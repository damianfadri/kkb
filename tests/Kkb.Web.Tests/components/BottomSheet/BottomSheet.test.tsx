import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
import BottomSheet from '@src/components/BottomSheet/BottomSheet'
import { useIsMobile } from '@src/hooks/useIsMobile'
import { mockViewport } from '../../utils'

function sheetLabel(label = 'Options') {
  return screen.getByRole('dialog', { name: label })
}

describe('BottomSheet', () => {
  it('renders children in a dialog', () => {
    render(
      <BottomSheet onClose={vi.fn()} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    expect(sheetLabel()).toBeInTheDocument()
    expect(screen.getByText('Sheet body')).toBeInTheDocument()
  })

  it('closes on backdrop tap and Escape', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet onClose={onClose} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    const backdrop = sheetLabel().parentElement as HTMLElement
    fireEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('keeps taps inside the sheet', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet onClose={onClose} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    fireEvent.click(screen.getByText('Sheet body'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes on a long downward drag', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet onClose={onClose} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    const zone = document.querySelector(
      '.sheet-handle-zone',
    ) as HTMLElement
    fireEvent.mouseDown(zone, { clientY: 100 })
    fireEvent.mouseMove(zone, { buttons: 1, clientY: 250 })
    fireEvent.mouseUp(zone)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('stays open on a short drag', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet onClose={onClose} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    const zone = document.querySelector(
      '.sheet-handle-zone',
    ) as HTMLElement
    fireEvent.mouseDown(zone, { clientY: 100 })
    fireEvent.mouseMove(zone, { buttons: 1, clientY: 120 })
    fireEvent.mouseUp(zone)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('locks body scroll while open', () => {
    const view = render(
      <BottomSheet onClose={vi.fn()} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    expect(document.body.style.overflow).toBe('hidden')
    view.unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('closes on a long touch drag', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet onClose={onClose} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    const zone = document.querySelector(
      '.sheet-handle-zone',
    ) as HTMLElement
    fireEvent.touchStart(zone, { touches: [{ clientY: 100 }] })
    fireEvent.touchMove(zone, { touches: [{ clientY: 250 }] })
    fireEvent.touchEnd(zone)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('ignores upward drags', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet onClose={onClose} label="Options">
        <p>Sheet body</p>
      </BottomSheet>,
    )
    const zone = document.querySelector(
      '.sheet-handle-zone',
    ) as HTMLElement
    fireEvent.mouseDown(zone, { clientY: 250 })
    fireEvent.mouseMove(zone, { buttons: 1, clientY: 100 })
    fireEvent.mouseUp(zone)
    expect(onClose).not.toHaveBeenCalled()
    expect(sheetLabel().style.transform).toBe('')
  })
})

describe('useIsMobile', () => {
  afterEach(() => {
    mockViewport(false)
  })

  it('reports desktop by default', () => {
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(false)
  })

  it('reports mobile under 800px', () => {
    mockViewport(true)
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(true)
  })
})
