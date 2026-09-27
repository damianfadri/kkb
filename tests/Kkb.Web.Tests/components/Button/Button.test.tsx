import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Button from '@src/components/Button/Button'

describe('Button', () => {
  it('renders children with the primary style', () => {
    render(<Button>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toHaveClass('button', 'button-primary')
    expect(button).toHaveAttribute('type', 'button')
  })

  it('applies the requested variant', () => {
    render(<Button variant="danger">Delete</Button>)
    expect(
      screen.getByRole('button', { name: 'Delete' }),
    ).toHaveClass('button-danger')
  })

  it('merges a custom className', () => {
    render(<Button className="extra">Go</Button>)
    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass(
      'button',
      'button-primary',
      'extra',
    )
  })

  it('forwards clicks and native props', () => {
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} aria-label="Close dialog">
        X
      </Button>,
    )
    const button = screen.getByRole('button', {
      name: 'Close dialog',
    })
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})
