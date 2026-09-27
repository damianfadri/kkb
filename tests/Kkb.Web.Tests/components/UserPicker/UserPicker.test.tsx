import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import UserPicker from '@src/components/UserPicker/UserPicker'
import type { User } from '@src/types'
import { mockViewport, resetApp } from '../../utils'

function user(id: string, name: string): User {
  return { id, name, color: 'red' }
}

function pickerProps(users: User[]) {
  return {
    position: { top: 10, left: 20 },
    users,
    selectedIds: ['1'],
    onAssign: vi.fn(),
    onToggle: vi.fn(),
    onAdd: vi.fn(),
    onClose: vi.fn(),
  }
}

function searchBox(): HTMLInputElement {
  return screen.getByPlaceholderText(
    'Search or add a name',
  ) as HTMLInputElement
}

describe('UserPicker', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('lists people and marks the selected one', () => {
    render(
      <UserPicker
        {...pickerProps([user('1', 'Ana'), user('2', 'Bo')])}
      />,
    )
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(screen.getByText('Bo')).toBeInTheDocument()
    expect(screen.getByText('✓')).toBeInTheDocument()
  })

  it('toggles assignment on click', () => {
    const props = pickerProps([user('1', 'Ana')])
    render(<UserPicker {...props} />)
    fireEvent.click(screen.getByText('Ana'))
    expect(props.onToggle).toHaveBeenCalledWith('1')
  })

  it('title-cases the draft while typing', () => {
    render(<UserPicker {...pickerProps([])} />)
    fireEvent.change(searchBox(), { target: { value: 'ana' } })
    expect(searchBox().value).toBe('Ana')
  })

  it('assigns when the search matches one person', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} />)
    const form = searchBox().closest('form') as HTMLFormElement
    fireEvent.change(searchBox(), { target: { value: 'bo' } })
    fireEvent.submit(form)
    expect(props.onAssign).toHaveBeenCalledWith('2')
  })

  it('adds a new name when nothing matches', () => {
    const props = pickerProps([user('1', 'Ana')])
    render(<UserPicker {...props} />)
    const form = searchBox().closest('form') as HTMLFormElement
    fireEvent.change(searchBox(), { target: { value: 'cy' } })
    fireEvent.submit(form)
    expect(props.onAdd).toHaveBeenCalledWith('Cy')
  })

  it('shakes instead of guessing on many matches', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Abe')])
    render(<UserPicker {...props} />)
    const form = searchBox().closest('form') as HTMLFormElement
    fireEvent.change(searchBox(), { target: { value: 'a' } })
    fireEvent.submit(form)
    expect(props.onAssign).not.toHaveBeenCalled()
    expect(searchBox()).toHaveClass('shake')
  })

  it('closes on Escape', () => {
    const props = pickerProps([])
    render(<UserPicker {...props} />)
    fireEvent.keyDown(searchBox(), { key: 'Escape' })
    expect(props.onClose).toHaveBeenCalled()
  })

  it('explains an empty address book', () => {
    render(<UserPicker {...pickerProps([])} />)
    expect(screen.getByText('No one here yet.')).toBeInTheDocument()
  })

  it('offers to add an unmatched search', () => {
    render(<UserPicker {...pickerProps([user('1', 'Ana')])} />)
    fireEvent.change(searchBox(), { target: { value: 'zor' } })
    expect(
      screen.getByText('No match for "Zor".'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Press Enter to add it.'),
    ).toBeInTheDocument()
  })

  it('sorts the selected person first', () => {
    render(
      <UserPicker
        {...pickerProps([user('1', 'Ana'), user('2', 'Bo')])}
        selectedIds={['2']}
      />,
    )
    const buttons = screen.getAllByRole('button')
    expect(buttons[0]).toHaveTextContent('Bo')
    expect(buttons[1]).toHaveTextContent('Ana')
  })

  it('limits the list to names matching the search', () => {
    render(
      <UserPicker
        {...pickerProps([
          user('1', 'Ana'),
          user('2', 'Bo'),
          user('3', 'Cy'),
        ])}
      />,
    )
    fireEvent.change(searchBox(), { target: { value: 'an' } })
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveTextContent('Ana')
    expect(screen.queryByText('Bo')).toBeNull()
    expect(screen.queryByText('Cy')).toBeNull()
  })

  it('stops shaking when the animation ends', () => {
    render(
      <UserPicker
        {...pickerProps([user('1', 'Ana'), user('2', 'Abe')])}
      />,
    )
    const form = searchBox().closest('form') as HTMLFormElement
    fireEvent.change(searchBox(), { target: { value: 'a' } })
    fireEvent.submit(form)
    expect(searchBox()).toHaveClass('shake')
    fireEvent.animationEnd(searchBox())
    expect(searchBox()).not.toHaveClass('shake')
  })

  it('caps the draft at twelve characters', () => {
    render(<UserPicker {...pickerProps([])} />)
    expect(searchBox()).toHaveAttribute('maxlength', '12')
  })

  it('focuses the search box on open', () => {
    render(<UserPicker {...pickerProps([])} />)
    expect(searchBox()).toHaveFocus()
  })
})

describe('UserPicker on mobile', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(true)
  })

  it('leaves focus alone on open', () => {
    render(<UserPicker {...pickerProps([])} />)
    expect(searchBox()).not.toHaveFocus()
  })
})
