import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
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
    onSetSelection: vi.fn(),
    onAdd: vi.fn(),
    onClose: vi.fn(),
  }
}

function listButtons(): HTMLElement[] {
  const list = document.querySelector('.picker-list') as HTMLElement
  return within(list).getAllByRole('button')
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

  it('keeps the order of addition when someone is selected', () => {
    render(
      <UserPicker
        {...pickerProps([user('1', 'Ana'), user('2', 'Bo')])}
        selectedIds={['2']}
      />,
    )
    const buttons = listButtons()
    expect(buttons[0]).toHaveTextContent('Ana')
    expect(buttons[1]).toHaveTextContent('Bo')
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
    const buttons = listButtons()
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveTextContent('Ana')
    expect(screen.queryByText('Bo')).toBeNull()
    expect(screen.queryByText('Cy')).toBeNull()
  })

  it('selects every listed person', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(props.onSetSelection).toHaveBeenCalledWith(['1', '2'])
  })

  it('clears every listed person', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} selectedIds={['1', '2']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Select none' }))
    expect(props.onSetSelection).toHaveBeenCalledWith([])
  })

  it('selects only the people matching the search', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} selectedIds={[]} />)
    fireEvent.change(searchBox(), { target: { value: 'an' } })
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(props.onSetSelection).toHaveBeenCalledWith(['1'])
  })

  it('clears only the people matching the search', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} selectedIds={['1', '2']} />)
    fireEvent.change(searchBox(), { target: { value: 'an' } })
    fireEvent.click(screen.getByRole('button', { name: 'Select none' }))
    expect(props.onSetSelection).toHaveBeenCalledWith(['2'])
  })

  it('disables the bulk buttons when they would change nothing', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} selectedIds={[]} />)
    expect(
      screen.getByRole('button', { name: 'Select all' }),
    ).toBeEnabled()
    expect(
      screen.getByRole('button', { name: 'Select none' }),
    ).toBeDisabled()
  })

  it('keeps a chosen person the search hides', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} selectedIds={['2']} />)
    fireEvent.change(searchBox(), { target: { value: 'an' } })
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(props.onSetSelection).toHaveBeenCalledWith(['2', '1'])
  })

  it('disables select all once every listed person is chosen', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} selectedIds={['1', '2']} />)
    expect(
      screen.getByRole('button', { name: 'Select all' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Select none' }),
    ).toBeEnabled()
  })

  it('hides the bulk buttons without people', () => {
    render(<UserPicker {...pickerProps([])} />)
    expect(
      screen.queryByRole('button', { name: 'Select all' }),
    ).toBeNull()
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

  it('keeps the bulk buttons in the sheet', () => {
    render(<UserPicker {...pickerProps([user('1', 'Ana')])} />)
    expect(
      screen.getByRole('button', { name: 'Select all' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Select none' }),
    ).toBeInTheDocument()
  })

  it('selects everyone from the sheet', () => {
    const props = pickerProps([user('1', 'Ana'), user('2', 'Bo')])
    render(<UserPicker {...props} selectedIds={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(props.onSetSelection).toHaveBeenCalledWith(['1', '2'])
  })
})
