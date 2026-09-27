import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import UploadScreen from '@src/components/UploadScreen/UploadScreen'

function pickFile(view: HTMLElement, file: File) {
  const input = view.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement
  fireEvent.change(input, { target: { files: [file] } })
}

describe('UploadScreen', () => {
  it('shows the hero and picker', () => {
    const view = render(
      <UploadScreen onFile={vi.fn()} error={null} />,
    )
    expect(
      screen.getByRole('heading', { name: 'Split your bill in seconds' }),
    ).toBeInTheDocument()
    expect(view.container.querySelector('input[type="file"]')).not.toBeNull()
  })

  it('hides the error banner without an error', () => {
    render(<UploadScreen onFile={vi.fn()} error={null} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the error banner and still accepts files', () => {
    const onFile = vi.fn()
    const view = render(
      <UploadScreen onFile={onFile} error="Too blurry." />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Too blurry.')
    const file = new File(['bytes'], 'r.jpg')
    pickFile(view.container, file)
    expect(onFile).toHaveBeenCalledWith(file)
  })
})
