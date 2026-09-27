import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import FilePicker from '@src/components/FilePicker/FilePicker'

function dropzone() {
  return screen.getByRole('button', {
    name: 'Upload a receipt photo',
  })
}

function dropFile(zone: HTMLElement, file: File) {
  fireEvent.drop(zone, { dataTransfer: { files: [file] } })
}

describe('FilePicker', () => {
  afterEach(() => {
    Reflect.deleteProperty(
      window as unknown as Record<string, unknown>,
      'showOpenFilePicker',
    )
    vi.restoreAllMocks()
  })

  it('sends dropped files', () => {
    const onFile = vi.fn()
    render(<FilePicker onFile={onFile} />)
    const file = new File(['bytes'], 'r.jpg')
    dropFile(dropzone(), file)
    expect(onFile).toHaveBeenCalledWith(file)
  })

  it('ignores drops without files', () => {
    const onFile = vi.fn()
    render(<FilePicker onFile={onFile} />)
    fireEvent.drop(dropzone(), {
      dataTransfer: { files: [] },
    })
    expect(onFile).not.toHaveBeenCalled()
  })

  it('highlights while dragging', () => {
    render(<FilePicker onFile={vi.fn()} />)
    const zone = dropzone()
    fireEvent.dragEnter(zone)
    expect(zone).toHaveClass('dragging')
    fireEvent.dragLeave(zone)
    expect(zone).not.toHaveClass('dragging')
  })

  it('opens the input on keyboard', () => {
    const click = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {})
    render(<FilePicker onFile={vi.fn()} />)
    fireEvent.keyDown(dropzone(), { key: 'Enter' })
    expect(click).toHaveBeenCalledOnce()
  })

  it('uses the system picker when available', async () => {
    const onFile = vi.fn()
    const file = new File(['bytes'], 'r.jpg')
    const picker = vi.fn(async () => [{ getFile: async () => file }])
    Object.defineProperty(window, 'showOpenFilePicker', {
      writable: true,
      configurable: true,
      value: picker,
    })
    render(<FilePicker onFile={onFile} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Choose a receipt photo' }),
    )
    await vi.waitFor(() => {
      expect(onFile).toHaveBeenCalledWith(file)
    })
  })

  it('stays silent when the picker is cancelled', async () => {
    const onFile = vi.fn()
    const abort = new Error('cancelled')
    abort.name = 'AbortError'
    const picker = vi.fn(async () => {
      throw abort
    })
    Object.defineProperty(window, 'showOpenFilePicker', {
      writable: true,
      configurable: true,
      value: picker,
    })
    render(<FilePicker onFile={onFile} />)
    fireEvent.keyDown(dropzone(), { key: ' ' })
    await vi.waitFor(() => {
      expect(picker).toHaveBeenCalledOnce()
    })
    expect(onFile).not.toHaveBeenCalled()
  })

  it('opens the file input on a dropzone click', () => {
    const click = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {})
    render(<FilePicker onFile={vi.fn()} />)
    fireEvent.click(dropzone())
    expect(click).toHaveBeenCalledOnce()
  })

  it('highlights while a file hovers over', () => {
    render(<FilePicker onFile={vi.fn()} />)
    fireEvent.dragOver(dropzone())
    expect(dropzone()).toHaveClass('dragging')
  })

  it('clears the input after a pick', () => {
    const onFile = vi.fn()
    const view = render(<FilePicker onFile={onFile} />)
    const input = view.container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement
    const file = new File(['bytes'], 'r.jpg')
    fireEvent.change(input, { target: { files: [file] } })
    expect(onFile).toHaveBeenCalledWith(file)
    expect(input.value).toBe('')
  })
})
