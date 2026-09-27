import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import App from '@src/App'
import { useReceiptStore } from '@src/store'
import { APP_VERSION } from '@src/version'
import {
  computedFixture,
  mockViewport,
  resetApp,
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
      screen.getByText(`Generated using KKB ${APP_VERSION}`),
    ).toBeInTheDocument()
  })

  it('opens a saved receipt at its id', () => {
    useReceiptStore
      .getState()
      .acceptResult('bookmarked', computedFixture())
    appAt('/receipt/bookmarked')
    expect(screen.getByText('Your receipt')).toBeInTheDocument()
    expect(
      screen.getByText(`Generated using KKB ${APP_VERSION}`),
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
