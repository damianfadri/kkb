import { act } from 'react'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import ReceiptView from '@src/routes/ReceiptView'
import { useReceiptStore } from '@src/store'
import {
  computedFixture,
  mockViewport,
  resetApp,
} from '../utils'

function receiptAt(hash: string) {
  return render(
    <MemoryRouter initialEntries={[`/receipt/${hash}`]}>
      <Routes>
        <Route path="/" element={<p>Upload</p>} />
        <Route path="/receipt/:hash" element={<ReceiptView />} />
      </Routes>
    </MemoryRouter>,
  )
}

function seedCached(hash: string): void {
  localStorage.setItem(
    `kkb:${hash}`,
    JSON.stringify({
      computedReceipt: computedFixture(),
      title: 'Saved lunch',
      users: [],
      ownerOf: {},
      version: 4,
    }),
  )
}

function openMenu(view: HTMLElement) {
  const options = view.querySelector(
    '[aria-label="Receipt options"]',
  ) as HTMLElement
  fireEvent.click(options)
}

describe('ReceiptView', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('hydrates a saved receipt', () => {
    useReceiptStore
      .getState()
      .acceptResult('saved-one', computedFixture())
    useReceiptStore.getState().reset()
    const saved = {
      computedReceipt: computedFixture(),
      title: 'Saved lunch',
      users: [],
      ownerOf: {},
    }
    localStorage.setItem(
      'kkb:saved-one',
      JSON.stringify({ ...saved, version: 4 }),
    )
    receiptAt('saved-one')
    expect(screen.getByText('Saved lunch')).toBeInTheDocument()
    expect(
      useReceiptStore.getState().receiptHash,
    ).toBe('saved-one')
  })

  it('falls back to upload for unknown ids', () => {
    receiptAt('unknown-id')
    expect(screen.getByText('Upload')).toBeInTheDocument()
  })

  it('returns to upload and clears the store on request', () => {
    seedCached('saved-two')
    receiptAt('saved-two')
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Upload another receipt',
      }),
    )
    expect(screen.getByText('Upload')).toBeInTheDocument()
    expect(useReceiptStore.getState().receipt).toBeNull()
    expect(useReceiptStore.getState().receiptHash).toBeNull()
  })

  it('crumples, forgets the cache entry, and goes home', () => {
    vi.useFakeTimers()
    seedCached('doomed')
    const view = receiptAt('doomed')
    openMenu(view.container)
    fireEvent.click(screen.getByText('Delete receipt'))
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete' }),
    )
    const result = view.container.querySelector(
      '.result-screen',
    )
    expect(result).toHaveClass('crumpling')
    act(() => {
      vi.advanceTimersByTime(700)
    })
    expect(localStorage.getItem('kkb:doomed')).toBeNull()
    expect(screen.getByText('Upload')).toBeInTheDocument()
  })
})
