import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import EditableText from '@src/components/EditableText/EditableText'

function editable(onCommit: (value: string) => void) {
  return (
    <EditableText
      value="Hello"
      onCommit={onCommit}
      renderDisplay={(startEditing) => (
        <button type="button" onClick={startEditing}>
          Show Hello
        </button>
      )}
    />
  )
}

describe('EditableText', () => {
  it('renders the display until editing starts', () => {
    render(editable(vi.fn()))
    expect(
      screen.getByRole('button', { name: 'Show Hello' }),
    ).toBeInTheDocument()
    expect(screen.queryByDisplayValue('Hello')).toBeNull()
  })

  it('commits on Enter', () => {
    const onCommit = vi.fn()
    render(editable(onCommit))
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByDisplayValue('Hello')
    fireEvent.change(input, { target: { value: 'Hi' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCommit).toHaveBeenCalledWith('Hi')
    expect(
      screen.getByRole('button', { name: 'Show Hello' }),
    ).toBeInTheDocument()
  })

  it('commits on blur', () => {
    const onCommit = vi.fn()
    render(editable(onCommit))
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByDisplayValue('Hello')
    fireEvent.change(input, { target: { value: 'Yo' } })
    fireEvent.blur(input)
    expect(onCommit).toHaveBeenCalledWith('Yo')
  })

  it('cancels on Escape without committing', () => {
    const onCommit = vi.fn()
    render(editable(onCommit))
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByDisplayValue('Hello')
    fireEvent.change(input, { target: { value: 'Nope' } })
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(onCommit).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Show Hello' }),
    ).toBeInTheDocument()
  })

  it('forgets the draft after cancel', () => {
    render(editable(vi.fn()))
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByDisplayValue('Hello')
    fireEvent.change(input, { target: { value: 'Nope' } })
    fireEvent.keyDown(input, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByDisplayValue('Hello')).toBeInTheDocument()
  })

  it('forwards input props and render wrappers', () => {
    render(
      <EditableText
        value="Hello"
        onCommit={vi.fn()}
        maxLength={5}
        ariaLabel="Rename"
        renderDisplay={(startEditing) => (
          <button type="button" onClick={startEditing}>
            Show Hello
          </button>
        )}
        renderInput={(input) => <label>Wrap {input}</label>}
      />,
    )
    fireEvent.click(screen.getByRole('button'))
    const input = screen.getByDisplayValue('Hello')
    expect(input).toHaveAttribute('maxlength', '5')
    expect(input).toHaveAttribute('aria-label', 'Rename')
    expect(screen.getByText('Wrap')).toBeInTheDocument()
  })

  it('selects the draft on focus', () => {
    const select = vi.spyOn(HTMLInputElement.prototype, 'select')
    render(editable(vi.fn()))
    fireEvent.click(screen.getByRole('button'))
    expect(select).toHaveBeenCalled()
    select.mockRestore()
  })

  it('sizes the input to the draft', () => {
    render(
      <EditableText
        value="Hello"
        onCommit={vi.fn()}
        autoSize
        renderDisplay={(startEditing) => (
          <button type="button" onClick={startEditing}>
            Show Hello
          </button>
        )}
      />,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByDisplayValue('Hello')).toHaveAttribute(
      'size',
      '6',
    )
  })
})
