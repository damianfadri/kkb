import './env'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

const reactActGlobal = globalThis as unknown as {
  IS_REACT_ACT_ENVIRONMENT: boolean
}
reactActGlobal.IS_REACT_ACT_ENVIRONMENT = true

function queryList(
  query: string,
  matches: boolean,
): MediaQueryList {
  return {
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => queryList(query, false),
})

afterEach(() => {
  cleanup()
})
