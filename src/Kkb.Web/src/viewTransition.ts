import { flushSync } from 'react-dom'

type ViewTransitionDocument = Document & {
  startViewTransition?: (
    update: () => void | Promise<void>,
  ) => { finished: Promise<void> }
}

const COMMIT_TIMEOUT_MS = 250

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function supportsViewTransitions(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof (document as ViewTransitionDocument).startViewTransition ===
      'function'
  )
}

export function runViewTransition(update: () => void): void {
  if (prefersReducedMotion() || !supportsViewTransitions()) {
    update()
    return
  }
  const doc = document as ViewTransitionDocument
  doc.startViewTransition!(() => {
    flushSync(update)
  })
}

let resolveCommit: (() => void) | null = null

export function signalCommit(): void {
  resolveCommit?.()
}

function nextCommit(): Promise<void> {
  return new Promise((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      resolveCommit = null
      window.clearTimeout(timer)
      resolve()
    }
    const timer = window.setTimeout(finish, COMMIT_TIMEOUT_MS)
    resolveCommit = finish
  })
}

function handlePopstate(): void {
  if (prefersReducedMotion() || !supportsViewTransitions()) return
  const doc = document as ViewTransitionDocument
  doc.startViewTransition!(() => nextCommit())
}

export function installHistoryTransitions(): void {
  if (typeof window === 'undefined') return
  window.removeEventListener('popstate', handlePopstate)
  window.addEventListener('popstate', handlePopstate)
}
