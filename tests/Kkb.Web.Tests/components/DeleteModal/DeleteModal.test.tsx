import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import DeleteModal from '@src/components/DeleteModal/DeleteModal'

function modal() {
  return {
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  }
}

describe('DeleteModal', () => {
  it('shows the title and message', () => {
    const handlers = modal()
    render(
      <DeleteModal
        title="Delete this receipt?"
        message="Gone forever."
        onConfirm={handlers.onConfirm}
        onCancel={handlers.onCancel}
      />,
    )
    expect(
      screen.getByRole('dialog', { name: 'Delete this receipt?' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Gone forever.')).toBeInTheDocument()
  })

  it('confirms deletion', () => {
    const handlers = modal()
    render(
      <DeleteModal
        title="Delete this receipt?"
        message="Gone forever."
        onConfirm={handlers.onConfirm}
        onCancel={handlers.onCancel}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(handlers.onConfirm).toHaveBeenCalledOnce()
  })

  it('cancels from the button, backdrop, and Escape', () => {
    const handlers = modal()
    const view = render(
      <DeleteModal
        title="Delete this receipt?"
        message="Gone forever."
        onConfirm={handlers.onConfirm}
        onCancel={handlers.onCancel}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(handlers.onCancel).toHaveBeenCalledTimes(1)
    const backdrop = view.container.firstChild as HTMLElement
    fireEvent.click(backdrop)
    expect(handlers.onCancel).toHaveBeenCalledTimes(2)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(handlers.onCancel).toHaveBeenCalledTimes(3)
  })

  it('keeps clicks inside the card', () => {
    const handlers = modal()
    render(
      <DeleteModal
        title="Delete this receipt?"
        message="Gone forever."
        onConfirm={handlers.onConfirm}
        onCancel={handlers.onCancel}
      />,
    )
    fireEvent.click(screen.getByText('Gone forever.'))
    expect(handlers.onCancel).not.toHaveBeenCalled()
  })
})
