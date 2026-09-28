import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { act, render, screen } from '@testing-library/react'
import App from '@src/App'
import { useReceiptStore } from '@src/store'
import { APP_VERSION } from '@src/version'
import {
  APP_TITLE,
  DEFAULT_RECEIPT_TITLE,
  TAB_TITLE_SUFFIX,
} from '@src/constants'
import {
  computedFixture,
  mockViewport,
  resetApp,
  seedReceipt,
} from './utils'

function appAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('opens the upload screen at the root', () => {
    appAt('/')
    expect(
      screen.getByRole('heading', {
        name: 'Split your bill in seconds',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(`kkb ${APP_VERSION}`),
    ).toBeInTheDocument()
  })

  it('opens a saved receipt at its id', () => {
    useReceiptStore
      .getState()
      .acceptResult('bookmarked', computedFixture())
    appAt('/receipt/bookmarked')
    expect(screen.getByText('Your receipt')).toBeInTheDocument()
    expect(
      screen.getByText(`kkb ${APP_VERSION}`),
    ).toBeInTheDocument()
  })

  it('redirects unknown paths to upload', async () => {
    appAt('/nope')
    expect(
      await screen.findByRole('heading', {
        name: 'Split your bill in seconds',
      }),
    ).toBeInTheDocument()
  })
})

describe('App tab title', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('shows the app title on the upload screen', () => {
    appAt('/')
    expect(document.title).toBe(APP_TITLE)
  })

  it('shows the receipt title on a saved receipt', () => {
    useReceiptStore
      .getState()
      .acceptResult('titled', computedFixture())
    useReceiptStore.getState().setTitle('Tahoe trip')
    appAt('/receipt/titled')
    expect(screen.getByText('Tahoe trip')).toBeInTheDocument()
    expect(document.title).toBe(`Tahoe trip${TAB_TITLE_SUFFIX}`)
  })

  it('follows the receipt title as it is renamed', () => {
    seedReceipt('renamed')
    appAt('/receipt/renamed')
    expect(document.title).toBe(
      `${DEFAULT_RECEIPT_TITLE}${TAB_TITLE_SUFFIX}`,
    )
    act(() => {
      useReceiptStore.getState().setTitle('Brunch')
    })
    expect(document.title).toBe(`Brunch${TAB_TITLE_SUFFIX}`)
  })

  it('restores the app title once the receipt is gone', () => {
    seedReceipt('cleared')
    appAt('/receipt/cleared')
    expect(document.title).not.toBe(APP_TITLE)
    act(() => {
      useReceiptStore.getState().reset()
    })
    expect(document.title).toBe(APP_TITLE)
  })
})
