import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import AvatarBundle from '@src/components/AvatarBundle/AvatarBundle'
import type { User } from '@src/types'

function user(id: string, name: string): User {
  return { id, name, color: 'red' }
}

describe('AvatarBundle', () => {
  it('shows an add button when nobody owns the item', () => {
    const onClick = vi.fn()
    render(<AvatarBundle owners={[]} onClick={onClick} />)
    const button = screen.getByRole('button', {
      name: 'Unassigned',
    })
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('shows one avatar for one owner', () => {
    render(
      <AvatarBundle
        owners={[user('1', 'Ana Santos')]}
        onClick={vi.fn()}
      />,
    )
    expect(screen.getByText('AS')).toBeInTheDocument()
  })

  it('collapses extra owners into a badge', () => {
    render(
      <AvatarBundle
        owners={[
          user('1', 'Ana Santos'),
          user('2', 'Bo Cruz'),
          user('3', 'Cy Diaz'),
        ]}
        onClick={vi.fn()}
      />,
    )
    expect(screen.getByText('+1')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '3 people' }),
    ).toBeInTheDocument()
  })

  it('stacks two owners without a badge', () => {
    const view = render(
      <AvatarBundle
        owners={[user('1', 'Ana Santos'), user('2', 'Bo Cruz')]}
        onClick={vi.fn()}
      />,
    )
    expect(
      screen.getByRole('button', { name: '2 people' }),
    ).toBeInTheDocument()
    expect(screen.getByText('AS')).toBeInTheDocument()
    expect(screen.getByText('BC')).toBeInTheDocument()
    expect(
      view.container.querySelector('.owner-badge'),
    ).toBeNull()
  })

  it('shows two avatars and a count for a crowd', () => {
    const view = render(
      <AvatarBundle
        owners={[
          user('1', 'Ana Santos'),
          user('2', 'Bo Cruz'),
          user('3', 'Cy Diaz'),
          user('4', 'Dan Reyes'),
          user('5', 'Eve Torres'),
        ]}
        onClick={vi.fn()}
      />,
    )
    expect(
      screen.getByRole('button', { name: '5 people' }),
    ).toBeInTheDocument()
    expect(screen.getByText('+3')).toBeInTheDocument()
    const avatars = view.container.querySelectorAll(
      '.owner-stack-avatar',
    )
    expect(avatars).toHaveLength(2)
  })
})
