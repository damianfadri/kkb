import { useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useTooltip } from '@src/components/Tooltip/Tooltip'
import { mockViewport, resetApp } from '../../utils'

function Harness() {
  const screenRef = useRef<HTMLElement>(null)
  const tip = useTooltip(screenRef)
  const show = (event: MouseEvent<HTMLElement>) => {
    tip.showTip(event, <span>Detail text</span>)
  }
  return (
    <section ref={screenRef}>
      <button type="button" onClick={show}>
        Hover me
      </button>
      <button type="button" onClick={tip.hideTip}>
        Hide
      </button>
      {tip.element}
    </section>
  )
}

function Mover(): ReactNode {
  const screenRef = useRef<HTMLElement>(null)
  const tip = useTooltip(screenRef)
  return (
    <section ref={screenRef}>
      <button
        type="button"
        onClick={(event) =>
          tip.showTip(event, <span>Detail text</span>)
        }
      >
        Show
      </button>
      <div onMouseMove={tip.moveTip}>Move zone</div>
      {tip.element}
    </section>
  )
}

function tooltip(): HTMLElement | null {
  return screen.queryByRole('tooltip')
}

function stubRect(el: HTMLElement): void {
  el.getBoundingClientRect = () => ({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 800,
    bottom: 600,
    width: 800,
    height: 600,
    toJSON: () => ({}),
  })
}

function stubTipSize(width: number, height: number): () => void {
  const oldWidth = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetWidth',
  )
  const oldHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetHeight',
  )
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    value: width,
  })
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    value: height,
  })
  return () => {
    if (oldWidth) {
      Object.defineProperty(
        HTMLElement.prototype,
        'offsetWidth',
        oldWidth,
      )
    }
    if (oldHeight) {
      Object.defineProperty(
        HTMLElement.prototype,
        'offsetHeight',
        oldHeight,
      )
    }
  }
}

describe('useTooltip on desktop', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('shows and hides tip content', () => {
    render(<Harness />)
    expect(tooltip()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Hover me' }))
    expect(tooltip()).toHaveTextContent('Detail text')
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }))
    expect(tooltip()).toBeNull()
  })

  it('anchors the tip at the cursor', () => {
    const view = render(<Mover />)
    const anchor = view.container.querySelector(
      'section',
    ) as HTMLElement
    stubRect(anchor)
    fireEvent.click(screen.getByRole('button', { name: 'Show' }), {
      clientX: 400,
      clientY: 300,
    })
    expect(screen.getByRole('tooltip')).toHaveClass(
      'tooltip-above',
    )
    expect(
      anchor.style.getPropertyValue('--tooltip-x'),
    ).toBe('400px')
    expect(
      anchor.style.getPropertyValue('--tooltip-y'),
    ).toBe('300px')
  })

  it('flips the tip below near the top edge', () => {
    const view = render(<Mover />)
    stubRect(view.container.querySelector('section') as HTMLElement)
    fireEvent.click(screen.getByRole('button', { name: 'Show' }), {
      clientX: 400,
      clientY: 5,
    })
    expect(screen.getByRole('tooltip')).toHaveClass(
      'tooltip-below',
    )
  })

  it('keeps the tip inside the screen while moving', () => {
    const restore = stubTipSize(200, 40)
    const view = render(<Mover />)
    const anchor = view.container.querySelector(
      'section',
    ) as HTMLElement
    stubRect(anchor)
    fireEvent.click(screen.getByRole('button', { name: 'Show' }), {
      clientX: 400,
      clientY: 300,
    })
    fireEvent.mouseMove(screen.getByText('Move zone'), {
      clientX: 20,
      clientY: 300,
    })
    expect(
      anchor.style.getPropertyValue('--tooltip-x'),
    ).toBe('110px')
    restore()
  })
})

describe('useTooltip on mobile', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(true)
  })

  it('shows tip content in a bottom sheet', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Hover me' }))
    expect(
      screen.getByRole('dialog', { name: 'Details' }),
    ).toHaveTextContent('Detail text')
  })

  it('moveTip stays silent on mobile', () => {
    function Mover(): ReactNode {
      const screenRef = useRef<HTMLElement>(null)
      const tip = useTooltip(screenRef)
      return (
        <section ref={screenRef}>
          <button
            type="button"
            onClick={(event) => tip.moveTip(event)}
          >
            Move
          </button>
          {tip.element}
        </section>
      )
    }
    render(<Mover />)
    fireEvent.click(screen.getByRole('button', { name: 'Move' }))
    expect(tooltip()).toBeNull()
  })
})
