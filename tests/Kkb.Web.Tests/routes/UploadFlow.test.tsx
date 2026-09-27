import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import UploadFlow from '@src/routes/UploadFlow'
import ReceiptView from '@src/routes/ReceiptView'
import { scanReceipt } from '@src/api'
import { saveReceipt } from '@src/cache'
import { hashFile } from '@src/cache'
import {
  computedFixture,
  mockViewport,
  resetApp,
  scannedFixture,
} from '../utils'

vi.mock('@src/api', () => ({ scanReceipt: vi.fn() }))

function mockedScan() {
  return vi.mocked(scanReceipt)
}

function flow() {
  return render(
    <MemoryRouter initialEntries={['/']} useTransitions={false}>
      <Routes>
        <Route path="/" element={<UploadFlow />} />
        <Route path="/receipt/:hash" element={<ReceiptView />} />
      </Routes>
    </MemoryRouter>,
  )
}

function uploadFile(view: HTMLElement, file: File) {
  const input = view.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement
  fireEvent.change(input, { target: { files: [file] } })
}

describe('UploadFlow', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
    mockedScan().mockReset()
  })

  it('scans a new photo and reveals its receipt', async () => {
    mockedScan().mockResolvedValue(scannedFixture())
    const file = new File(['bytes'], 'lunch.jpg')
    const view = flow()
    uploadFile(view.container, file)
    expect(await screen.findByText('Your receipt')).toBeInTheDocument()
    expect(
      await screen.findByText('Burger', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(mockedScan()).toHaveBeenCalledWith(file)
  })

  it('restores a cached receipt without scanning', async () => {
    const file = new File(['bytes'], 'lunch.jpg')
    const hash = await hashFile(file)
    saveReceipt(hash, {
      computedReceipt: computedFixture(),
      title: 'Lunch',
      users: [],
      ownerOf: {},
    })
    const view = flow()
    uploadFile(view.container, file)
    expect(
      await screen.findByText('Burger', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(mockedScan()).not.toHaveBeenCalled()
  })

  it('shows the server message when scanning fails', async () => {
    mockedScan().mockRejectedValue(new Error('Too blurry.'))
    const view = flow()
    uploadFile(view.container, new File(['bytes'], 'r.jpg'))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Too blurry.',
      )
      expect(
        screen.getByRole('heading', {
          name: 'Split your bill in seconds',
        }),
      ).toBeInTheDocument()
    })
  })

  it('falls back to a generic message for odd failures', async () => {
    mockedScan().mockImplementation(async () => {
      throw 'weird'
    })
    const view = flow()
    uploadFile(view.container, new File(['bytes'], 'r.jpg'))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong.',
    )
  })
})
