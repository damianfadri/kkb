import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ContextMenu from '@src/components/ContextMenu/ContextMenu'
import { mockViewport, resetApp } from '../../utils'

describe('ContextMenu on desktop', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('renders options at the given position', () => {
    render(
      <ContextMenu
        position={{ top: 10, left: 20 }}
        onClose={vi.fn()}
      >
        <button type="button">Pick me</button>
      </ContextMenu>,
    )
    expect(
      screen.getByRole('button', { name: 'Pick me' }),
    ).toBeInTheDocument()
  })

  it('closes on outside click and Escape', () => {
    const onClose = vi.fn()
    render(
      <ContextMenu
        position={{ top: 10, left: 20 }}
        onClose={onClose}
      >
        <button type="button">Pick me</button>
      </ContextMenu>,
    )
    fireEvent.click(document.body)
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('keeps clicks inside the menu', () => {
    const onClose = vi.fn()
    render(
      <ContextMenu
        position={{ top: 10, left: 20 }}
        onClose={onClose}
      >
        <button type="button">Pick me</button>
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pick me' }))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('sits at the given position', () => {
    const view = render(
      <ContextMenu
        position={{ top: 30, left: 40 }}
        onClose={vi.fn()}
      >
        <button type="button">Pick me</button>
      </ContextMenu>,
    )
    const menu = view.container.querySelector(
      '.context-menu',
    ) as HTMLElement
    expect(menu.style.top).toBe('30px')
    expect(menu.style.left).toBe('40px')
    expect(menu.style.transform).toBe('')
  })

  it('shifts left when right-aligned', () => {
    const view = render(
      <ContextMenu
        position={{ top: 30, left: 40 }}
        align="right"
        onClose={vi.fn()}
      >
        <button type="button">Pick me</button>
      </ContextMenu>,
    )
    const menu = view.container.querySelector(
      '.context-menu',
    ) as HTMLElement
    expect(menu.style.transform).toBe('translateX(-100%)')
  })
})

describe('ContextMenu on mobile', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(true)
  })

  it('renders options in a bottom sheet', () => {
    render(
      <ContextMenu
        position={{ top: 10, left: 20 }}
        onClose={vi.fn()}
      >
        <button type="button">Pick me</button>
      </ContextMenu>,
    )
    expect(
      screen.getByRole('dialog', { name: 'Options' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Pick me' }),
    ).toBeInTheDocument()
  })
})
