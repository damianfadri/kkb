import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  installHistoryTransitions,
  runViewTransition,
  signalCommit,
} from '@src/viewTransition'

type Update = () => void | Promise<void>

type Transition = { finished: Promise<void> }

const viewTransitionDocument = document as Document & {
  startViewTransition?: (update: Update) => Transition
}

function fakeTransition(): (update: Update) => Transition {
  return (update) => ({
    finished: Promise.resolve(update()).then(() => undefined),
  })
}

afterEach(() => {
  delete viewTransitionDocument.startViewTransition
  vi.restoreAllMocks()
})

describe('runViewTransition', () => {
  it('applies the update directly without the API', () => {
    const update = vi.fn()
    runViewTransition(update)
    expect(update).toHaveBeenCalledOnce()
  })

  it('wraps the update in a view transition when available', () => {
    const start = vi.fn(fakeTransition())
    viewTransitionDocument.startViewTransition = start
    const update = vi.fn()
    runViewTransition(update)
    expect(start).toHaveBeenCalledOnce()
    expect(update).toHaveBeenCalledOnce()
  })
})

describe('history transitions', () => {
  let captured: Update | null
  let start: ReturnType<typeof vi.fn>

  beforeEach(() => {
    captured = null
    start = vi.fn((update: Update) => {
      captured = update
      return { finished: Promise.resolve() }
    })
    viewTransitionDocument.startViewTransition = start
  })

  it('animates a back/forward navigation once React commits', async () => {
    installHistoryTransitions()
    window.dispatchEvent(new Event('popstate'))
    expect(start).toHaveBeenCalledOnce()
    expect(captured).not.toBeNull()
    const settled = Promise.resolve(captured!())
    signalCommit()
    await settled
  })

  it('leaves a navigation alone under reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    } as unknown as MediaQueryList)
    installHistoryTransitions()
    window.dispatchEvent(new Event('popstate'))
    expect(start).not.toHaveBeenCalled()
  })
})
