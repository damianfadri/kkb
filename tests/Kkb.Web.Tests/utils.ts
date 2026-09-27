import { useReceiptStore } from '@src/store'
import { processReceipt } from '@src/calc'
import type {
  ComputedReceipt,
  ScannedReceipt,
} from '@src/types'

export function resetApp(): void {
  localStorage.clear()
  useReceiptStore.getState().reset()
}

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

export function mockViewport(
  mobile: boolean,
  compact = false,
): void {
  window.matchMedia = (query: string) => {
    if (query === '(max-width: 800px)') {
      return queryList(query, mobile)
    }
    return queryList(query, compact)
  }
}

export function scannedFixture(): ScannedReceipt {
  return {
    serviceCharge: 35,
    discountPercent: 0,
    items: [
      {
        name: 'Burger',
        quantity: 1,
        amount: 250,
        discountPercent: 0,
      },
      {
        name: 'Fries',
        quantity: 2,
        amount: 200,
        discountPercent: 0,
      },
    ],
  }
}

export function computedFixture(): ComputedReceipt {
  return processReceipt(scannedFixture())
}

export function seedReceipt(
  hash = 'testhash',
): ComputedReceipt {
  const computed = computedFixture()
  useReceiptStore.getState().acceptResult(hash, computed)
  return computed
}
