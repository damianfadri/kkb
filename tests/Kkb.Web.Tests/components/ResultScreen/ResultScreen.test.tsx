import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import ResultScreen from '@src/components/ResultScreen/ResultScreen'
import { useReceiptStore } from '@src/store'
import { TITLE_MAX_LENGTH } from '@src/constants'
import {
  mockViewport,
  resetApp,
  seedReceipt,
} from '../../utils'

function resultScreen() {
  return render(
    <ResultScreen onReset={vi.fn()} onDelete={vi.fn()} />,
  )
}

function openMenu(view: HTMLElement) {
  const options = view.querySelector(
    '[aria-label="Receipt options"]',
  ) as HTMLElement
  fireEvent.click(options)
}

function truncateTitle(view: HTMLElement): HTMLElement {
  const text = view.querySelector(
    '.receipt-title-text',
  ) as HTMLElement
  Object.defineProperty(text, 'scrollWidth', {
    value: 500,
    configurable: true,
  })
  Object.defineProperty(text, 'clientWidth', {
    value: 100,
    configurable: true,
  })
  return text
}

describe('ResultScreen', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('shows the receipt title and panels', () => {
    seedReceipt()
    resultScreen()
    expect(screen.getByText('Untitled Receipt')).toBeInTheDocument()
    expect(screen.getByText('Your receipt')).toBeInTheDocument()
    expect(screen.getByText('Burger')).toBeInTheDocument()
  })

  it('shows shimmering placeholders while the receipt loads', () => {
    const view = resultScreen()
    expect(screen.getByText('Your receipt')).toBeInTheDocument()
    expect(view.container.querySelectorAll('.skeleton').length)
      .toBeGreaterThan(0)
    expect(screen.queryByText('Burger')).not.toBeInTheDocument()
    expect(view.container.querySelector('.result-screen'))
      .toHaveAttribute('aria-busy', 'true')
  })

  it('renames the receipt through the title editor', () => {
    seedReceipt()
    const view = resultScreen()
    const editIcon = view.container.querySelector(
      '.receipt-title svg',
    ) as HTMLElement
    fireEvent.click(editIcon)
    const input = screen.getByDisplayValue('Untitled Receipt')
    fireEvent.change(input, { target: { value: '  Party  ' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByText('Party')).toBeInTheDocument()
    expect(useReceiptStore.getState().title).toBe('Party')
  })

  it('restores the default title when cleared', () => {
    seedReceipt()
    const view = resultScreen()
    const editIcon = view.container.querySelector(
      '.receipt-title svg',
    ) as HTMLElement
    fireEvent.click(editIcon)
    const input = screen.getByDisplayValue('Untitled Receipt')
    fireEvent.change(input, { target: { value: '   ' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByText('Untitled Receipt')).toBeInTheDocument()
  })

  it('caps the title and labels the editor', () => {
    seedReceipt()
    const view = resultScreen()
    const editIcon = view.container.querySelector(
      '.receipt-title svg',
    ) as HTMLElement
    fireEvent.click(editIcon)
    const input = screen.getByDisplayValue('Untitled Receipt')
    expect(input).toHaveAttribute('maxlength', `${TITLE_MAX_LENGTH}`)
    expect(input).toHaveAttribute('aria-label', 'Receipt title')
  })

  it('recalculates the service charge from the menu', () => {
    seedReceipt()
    const view = resultScreen()
    openMenu(view.container)
    fireEvent.click(screen.getByText('Recalculate SC'))
    expect(screen.queryByText('Recalculate SC')).toBeNull()
    expect(
      useReceiptStore.getState().receipt?.serviceCharge,
    ).toBe(35)
  })

  it('recalculates without discount from the menu', () => {
    seedReceipt()
    const view = resultScreen()
    openMenu(view.container)
    fireEvent.click(
      screen.getByText('Recalculate SC w/o Discount'),
    )
    expect(
      screen.queryByText('Recalculate SC w/o Discount'),
    ).toBeNull()
  })

  it('cancels deletion and keeps the receipt', () => {
    const onDelete = vi.fn()
    seedReceipt()
    const view = render(
      <ResultScreen onReset={vi.fn()} onDelete={onDelete} />,
    )
    openMenu(view.container)
    fireEvent.click(screen.getByText('Delete receipt'))
    expect(
      screen.getByText('Delete this receipt?'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onDelete).not.toHaveBeenCalled()
    expect(
      screen.queryByText('Delete this receipt?'),
    ).not.toBeInTheDocument()
  })

  it('confirms deletion', () => {
    const onDelete = vi.fn()
    seedReceipt()
    const view = render(
      <ResultScreen onReset={vi.fn()} onDelete={onDelete} />,
    )
    openMenu(view.container)
    fireEvent.click(screen.getByText('Delete receipt'))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledOnce()
  })

  it('returns to upload on request', () => {
    const onReset = vi.fn()
    seedReceipt()
    render(<ResultScreen onReset={onReset} onDelete={vi.fn()} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Upload another receipt' }),
    )
    expect(onReset).toHaveBeenCalledOnce()
  })

  it('toggles the options menu closed again', () => {
    seedReceipt()
    const view = resultScreen()
    const options = view.container.querySelector(
      '[aria-label="Receipt options"]',
    ) as HTMLElement
    expect(options).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(options)
    expect(options).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(options)
    expect(screen.queryByText('Recalculate SC')).toBeNull()
    expect(options).toHaveAttribute('aria-expanded', 'false')
  })

  it('reveals a cut-off title on hover', () => {
    seedReceipt()
    useReceiptStore.getState().setTitle('A very long title')
    const view = resultScreen()
    fireEvent.mouseEnter(truncateTitle(view.container), {
      clientX: 120,
      clientY: 80,
    })
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'A very long title',
    )
  })

  it('stays silent when the title fits', () => {
    seedReceipt()
    const view = resultScreen()
    const text = view.container.querySelector(
      '.receipt-title-text',
    ) as HTMLElement
    fireEvent.mouseEnter(text)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('lists a person in the summary after adding them in the picker', () => {
    seedReceipt()
    const view = resultScreen()
    expect(
      screen.getByText('No one here yet.'),
    ).toBeInTheDocument()
    const unassigned = screen.getAllByRole('button', {
      name: 'Unassigned',
    })[0]
    fireEvent.click(unassigned)
    const box = screen.getByPlaceholderText(
      'Search or add a name',
    ) as HTMLInputElement
    const form = box.closest('form') as HTMLFormElement
    fireEvent.change(box, { target: { value: 'ana' } })
    fireEvent.submit(form)
    const summary = view.container.querySelector(
      '.users',
    ) as HTMLElement
    expect(
      within(summary).getByText('Ana'),
    ).toBeInTheDocument()
  })

  it('strips a removed person from every row they owned', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    if (!ana) {
      throw new Error('Expected a user.')
    }
    state.ensureAssignment(computed.items[0].id, ana.id)
    state.ensureAssignment(computed.items[1].id, ana.id)
    const view = resultScreen()
    expect(
      screen.getAllByRole('button', { name: 'Ana' }),
    ).toHaveLength(2)
    expect(
      screen.getAllByRole('button', { name: 'Unassigned' }),
    ).toHaveLength(1)
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Ana' }),
    )
    expect(
      screen.queryByRole('button', { name: 'Ana' }),
    ).toBeNull()
    expect(
      screen.getAllByRole('button', { name: 'Unassigned' }),
    ).toHaveLength(3)
    expect(
      Object.values(useReceiptStore.getState().ownerOf),
    ).toEqual([[], [], []])
  })

  it('keeps the remaining owner when a shared row loses one', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    const bo = state.addUser('Bo')
    if (!ana || !bo) {
      throw new Error('Expected users.')
    }
    state.ensureAssignment(computed.items[0].id, ana.id)
    state.ensureAssignment(computed.items[0].id, bo.id)
    const view = resultScreen()
    expect(
      screen.getByRole('button', { name: '2 people' }),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Ana' }),
    )
    expect(
      screen.queryByRole('button', { name: '2 people' }),
    ).toBeNull()
    expect(
      screen.getAllByRole('button', { name: 'Bo' }),
    ).toHaveLength(1)
    expect(
      screen.queryByRole('button', { name: 'Remove Ana' }),
    ).toBeNull()
    expect(
      useReceiptStore.getState().ownerOf[computed.items[0].id],
    ).toEqual([bo.id])
  })
})

describe('ResultScreen on mobile', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(true)
  })

  it('opens a row breakdown as a sheet on tap', () => {
    seedReceipt()
    const view = render(
      <ResultScreen onReset={vi.fn()} onDelete={vi.fn()} />,
    )
    const totals = view.container.querySelectorAll(
      'tbody .col-total',
    )
    fireEvent.click(totals[0])
    const dialog = screen.getByRole('dialog', { name: 'Details' })
    expect(dialog).toHaveTextContent('Service charge')
    expect(dialog).toHaveTextContent('250.00')
    const backdrop = dialog.parentElement as HTMLElement
    fireEvent.click(backdrop)
    expect(
      screen.queryByRole('dialog', { name: 'Details' }),
    ).toBeNull()
  })

  it('keeps a row breakdown open after the tap leaves the row', () => {
    seedReceipt()
    const view = render(
      <ResultScreen onReset={vi.fn()} onDelete={vi.fn()} />,
    )
    const totals = view.container.querySelectorAll(
      'tbody .col-total',
    )
    fireEvent.click(totals[0])
    fireEvent.mouseLeave(totals[0])
    expect(
      screen.getByRole('dialog', { name: 'Details' }),
    ).toHaveTextContent('Service charge')
  })

  it('keeps a bill breakdown open after the tap leaves it', () => {
    seedReceipt()
    const view = render(
      <ResultScreen onReset={vi.fn()} onDelete={vi.fn()} />,
    )
    const totals = view.container.querySelectorAll(
      'tfoot .col-total',
    )
    fireEvent.click(totals[0])
    fireEvent.mouseLeave(totals[0])
    expect(
      screen.getByRole('dialog', { name: 'Details' }),
    ).toHaveTextContent('485.00')
  })

  it('reveals a cut-off title on tap', () => {
    seedReceipt()
    useReceiptStore.getState().setTitle('A very long title')
    const view = render(
      <ResultScreen onReset={vi.fn()} onDelete={vi.fn()} />,
    )
    fireEvent.click(truncateTitle(view.container))
    expect(
      screen.getByRole('dialog', { name: 'Details' }),
    ).toHaveTextContent('A very long title')
  })

  it('keeps a cut-off title open after the tap leaves it', () => {
    seedReceipt()
    useReceiptStore.getState().setTitle('A very long title')
    const view = render(
      <ResultScreen onReset={vi.fn()} onDelete={vi.fn()} />,
    )
    const title = truncateTitle(view.container)
    fireEvent.click(title)
    fireEvent.mouseLeave(title)
    expect(
      screen.getByRole('dialog', { name: 'Details' }),
    ).toHaveTextContent('A very long title')
  })
})
