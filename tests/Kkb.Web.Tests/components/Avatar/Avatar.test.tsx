import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Avatar from '@src/components/Avatar/Avatar'

describe('Avatar', () => {
  it('shows initials for two names', () => {
    render(<Avatar name="Ada Lovelace" color="red" />)
    expect(screen.getByText('AL')).toBeInTheDocument()
  })

  it('shows one initial for one name', () => {
    render(<Avatar name="ana" color="red" />)
    expect(screen.getByText('A')).toBeInTheDocument()
  })

  it('shows a plus when empty', () => {
    render(<Avatar name="" color="red" empty />)
    expect(screen.getByText('+')).toBeInTheDocument()
  })

  it('renders a button when clickable', () => {
    const onClick = vi.fn()
    render(<Avatar name="Ana" color="red" onClick={onClick} />)
    const button = screen.getByRole('button', { name: 'Ana' })
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('renders plain text when not clickable', () => {
    render(<Avatar name="Ana" color="red" />)
    expect(
      screen.queryByRole('button'),
    ).not.toBeInTheDocument()
    expect(screen.getByText('A')).toBeInTheDocument()
  })

  it('falls back to a question mark without letters', () => {
    render(<Avatar name="   " color="red" />)
    expect(screen.getByText('?')).toBeInTheDocument()
  })

  it('paints the circle with the color variable', () => {
    const view = render(<Avatar name="Ana" color="#123456" />)
    const avatar = view.container.querySelector(
      '.avatar',
    ) as HTMLElement
    expect(
      avatar.style.getPropertyValue('--avatar-color'),
    ).toBe('#123456')
    expect(
      avatar.querySelector('.avatar-circle')?.textContent,
    ).toBe('A')
  })
})
