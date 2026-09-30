import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import ReceiptPanel from '@src/components/ReceiptPanel/ReceiptPanel'
import { useReceiptStore } from '@src/store'
import { processReceipt } from '@src/calc'
import { formatPesos } from '@src/format'
import {
  mockViewport,
  resetApp,
  scannedFixture,
  seedReceipt,
} from '../../utils'

function panel() {
  return render(
    <ReceiptPanel
      showTip={vi.fn()}
      moveTip={vi.fn()}
      hideTip={vi.fn()}
    />,
  )
}

function owner(name: string) {
  const user = useReceiptStore.getState().addUser(name)
  if (!user) throw new Error(`Expected a user for ${name}.`)
  return user
}

function assign(itemId: string, ...names: string[]) {
  for (const name of names) {
    useReceiptStore.getState().ensureAssignment(itemId, owner(name).id)
  }
}

function mockMergeableViewport() {
  const listeners: Array<(event: MediaQueryListEvent) => void> = []
  const list = (query: string, matches: boolean): MediaQueryList => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: (_type, handler) => {
      if (query === '(max-width: 600px)') {
        listeners.push(handler as (event: MediaQueryListEvent) => void)
      }
    },
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })
  window.matchMedia = (query: string) =>
    list(query, query === '(max-width: 800px)')
  return (matches: boolean) =>
    listeners.forEach((handler) =>
      handler({ matches } as MediaQueryListEvent),
    )
}

describe('ReceiptPanel', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('renders every exploded row', () => {
    seedReceipt()
    panel()
    expect(screen.getByText('Burger')).toBeInTheDocument()
    expect(screen.getAllByText('Fries')).toHaveLength(2)
    expect(screen.getByText('250.00')).toBeInTheDocument()
  })

  it('renders the values the receipt provides', () => {
    const computed = seedReceipt()
    const view = panel()
    const header = Array.from(
      view.container.querySelectorAll('thead th'),
    ).map((cell) => cell.textContent ?? '')
    expect(header).toEqual([
      'Owner',
      'Item',
      'Amount',
      'SC (8%)',
      'Total',
    ])
    const rows = Array.from(
      view.container.querySelectorAll('tbody .item-row'),
    )
    expect(rows).toHaveLength(computed.items.length)
    const cells = rows.map((row) =>
      Array.from(row.querySelectorAll('td')).map(
        (cell) => cell.textContent ?? '',
      ),
    )
    expect(cells).toEqual([
      ['+', 'Burger', '250.00', '19.44', '269.44'],
      ['+', 'Fries', '100.00', '7.78', '107.78'],
      ['+', 'Fries', '100.00', '7.78', '107.78'],
    ])
    const foot = Array.from(
      view.container.querySelectorAll('tfoot td'),
    ).map((cell) => cell.textContent ?? '')
    expect(foot).toEqual(['', '', '450.00', '35.00', '485.00'])
  })

  it('heads the charge column with the floored rate', () => {
    seedReceipt()
    panel()
    expect(screen.getByText('SC (8%)')).toBeInTheDocument()
  })

  it('hides the discount column without discounts', () => {
    seedReceipt()
    panel()
    expect(screen.queryByText('Discount')).not.toBeInTheDocument()
  })

  it('shows the discount column with discounts', () => {    const scanned = scannedFixture()
    scanned.discountPercent = 10
    useReceiptStore
      .getState()
      .acceptResult('disc', processReceipt(scanned))
    panel()
    expect(screen.getByText('Discount')).toBeInTheDocument()
  })

  it('foots gross, charge, and bill totals', () => {
    seedReceipt()
    const view = panel()
    const foot = view.container.querySelector('tfoot')
    const text = foot?.textContent ?? ''
    expect(text).toContain('450.00')
    expect(text).toContain('35.00')
    expect(text).toContain('485.00')
  })

  it('foots the discount total with discounts', () => {
    const scanned = scannedFixture()
    scanned.discountPercent = 10
    useReceiptStore
      .getState()
      .acceptResult('disc-foot', processReceipt(scanned))
    const view = panel()
    const foot = view.container.querySelector('tfoot')
    const text = foot?.textContent ?? ''
    expect(text).toContain('450.00')
    expect(text).toContain('45.00')
    expect(text).toContain('35.00')
    expect(text).toContain('440.00')
  })

  it('commits a cell edit to the store', () => {
    const computed = seedReceipt()
    panel()
    fireEvent.click(screen.getByText('250.00'))
    const input = screen.getByDisplayValue('250.00')
    fireEvent.change(input, { target: { value: '300' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(
      useReceiptStore.getState().receipt?.items[0].amount,
    ).toBe(300)
    expect(computed.items[0].amount).toBe(250)
  })

  it('commits discount and charge edits to the store', () => {
    const scanned = scannedFixture()
    scanned.discountPercent = 10
    useReceiptStore
      .getState()
      .acceptResult('disc-edit', processReceipt(scanned))
    panel()
    fireEvent.click(screen.getByText('25.00'))
    const discountInput = screen.getByDisplayValue('25.00')
    fireEvent.change(discountInput, { target: { value: '30' } })
    fireEvent.keyDown(discountInput, { key: 'Enter' })
    const items = useReceiptStore.getState().receipt?.items ?? []
    expect(items[0].discount).toBe(30)
    const chargeText = formatPesos(items[0].serviceCharge)
    fireEvent.click(screen.getByText(chargeText))
    const chargeInput = screen.getByDisplayValue(chargeText)
    fireEvent.change(chargeInput, { target: { value: '9' } })
    fireEvent.keyDown(chargeInput, { key: 'Enter' })
    expect(
      useReceiptStore.getState().receipt?.items[0].serviceCharge,
    ).toBe(9)
  })

  it('ignores edits that are not positive money', () => {
    seedReceipt()
    panel()
    fireEvent.click(screen.getByText('250.00'))
    const input = screen.getByDisplayValue('250.00')
    fireEvent.change(input, { target: { value: 'abc' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(
      useReceiptStore.getState().receipt?.items[0].amount,
    ).toBe(250)
    fireEvent.change(input, { target: { value: '-5' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(
      useReceiptStore.getState().receipt?.items[0].amount,
    ).toBe(250)
  })

  it('adds a person and assigns them through the picker', () => {
    const computed = seedReceipt()
    panel()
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
    const state = useReceiptStore.getState()
    expect(state.users.map((user) => user.name)).toEqual(['Ana'])
    expect(state.ownerOf[computed.items[0].id]).toEqual([
      state.users[0].id,
    ])
  })

  it('toggles an assignment off from the picker', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    if (!ana) {
      throw new Error('Expected a user.')
    }
    state.ensureAssignment(computed.items[0].id, ana.id)
    panel()
    fireEvent.click(screen.getByRole('button', { name: 'Ana' }))
    fireEvent.click(screen.getByText('Ana'))
    expect(
      useReceiptStore.getState().ownerOf[computed.items[0].id],
    ).toEqual([])
    expect(
      screen.getAllByRole('button', { name: 'Unassigned' }),
    ).toHaveLength(3)
  })

  it('assigns everyone from the picker', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    const bo = state.addUser('Bo')
    if (!ana || !bo) {
      throw new Error('Expected users.')
    }
    panel()
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Unassigned' })[0],
    )
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(
      useReceiptStore.getState().ownerOf[computed.items[0].id],
    ).toEqual([ana.id, bo.id])
  })

  it('clears everyone from the picker', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    const bo = state.addUser('Bo')
    if (!ana || !bo) {
      throw new Error('Expected users.')
    }
    state.ensureAssignment(computed.items[0].id, ana.id)
    state.ensureAssignment(computed.items[0].id, bo.id)
    panel()
    fireEvent.click(
      screen.getByRole('button', { name: '2 people' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Select none' }))
    expect(
      useReceiptStore.getState().ownerOf[computed.items[0].id],
    ).toEqual([])
  })

  it('shows a row breakdown on tap on mobile', () => {
    mockViewport(true)
    const showTip = vi.fn()
    seedReceipt()
    const view = render(
      <ReceiptPanel
        showTip={showTip}
        moveTip={vi.fn()}
        hideTip={vi.fn()}
      />,
    )
    const totals = view.container.querySelectorAll(
      'tbody .col-total',
    )
    fireEvent.click(totals[0])
    expect(showTip).toHaveBeenCalledOnce()
  })

  it('breaks a row total into its parts', () => {
    mockViewport(true)
    const showTip = vi.fn()
    seedReceipt()
    const view = render(
      <ReceiptPanel
        showTip={showTip}
        moveTip={vi.fn()}
        hideTip={vi.fn()}
      />,
    )
    const totals = view.container.querySelectorAll(
      'tbody .col-total',
    )
    fireEvent.click(totals[0])
    const content = showTip.mock.calls[0][1]
    const breakdown = within(render(<div>{content}</div>).container)
    expect(breakdown.getByText('Amount:')).toBeInTheDocument()
    expect(
      breakdown.getByText('Service charge:'),
    ).toBeInTheDocument()
    expect(breakdown.getByText('Total:')).toBeInTheDocument()
    expect(breakdown.getByText('250.00')).toBeInTheDocument()
  })

  it('breaks the bill total into its parts', () => {
    mockViewport(true)
    const showTip = vi.fn()
    seedReceipt()
    const view = render(
      <ReceiptPanel
        showTip={showTip}
        moveTip={vi.fn()}
        hideTip={vi.fn()}
      />,
    )
    const totals = view.container.querySelectorAll(
      'tfoot .col-total',
    )
    fireEvent.click(totals[0])
    const content = showTip.mock.calls[0][1]
    const breakdown = within(render(<div>{content}</div>).container)
    expect(breakdown.getByText('450.00')).toBeInTheDocument()
    expect(breakdown.getByText('485.00')).toBeInTheDocument()
  })

  it('names the owners of a row on hover', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    if (!ana) {
      throw new Error('Expected a user.')
    }
    state.ensureAssignment(computed.items[0].id, ana.id)
    const showTip = vi.fn()
    const view = render(
      <ReceiptPanel
        showTip={showTip}
        moveTip={vi.fn()}
        hideTip={vi.fn()}
      />,
    )
    const owners = view.container.querySelectorAll(
      'tbody .col-owner',
    )
    fireEvent.mouseEnter(owners[0])
    expect(showTip).toHaveBeenCalledOnce()
    expect(showTip.mock.calls[0][1]).toBe('Ana')
    fireEvent.mouseEnter(owners[1])
    expect(showTip).toHaveBeenCalledOnce()
  })

  it('lists every owner name in the hover tip', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    const bo = state.addUser('Bo')
    if (!ana || !bo) {
      throw new Error('Expected users.')
    }
    state.ensureAssignment(computed.items[0].id, ana.id)
    state.ensureAssignment(computed.items[0].id, bo.id)
    const showTip = vi.fn()
    const view = render(
      <ReceiptPanel
        showTip={showTip}
        moveTip={vi.fn()}
        hideTip={vi.fn()}
      />,
    )
    const owner = view.container.querySelector(
      'tbody .col-owner',
    ) as HTMLElement
    fireEvent.mouseEnter(owner)
    expect(showTip).toHaveBeenCalledOnce()
    expect(showTip.mock.calls[0][1]).toBe('Ana, Bo')
  })

  it('closes the picker on a second avatar click', () => {
    seedReceipt()
    panel()
    const unassigned = screen.getAllByRole('button', {
      name: 'Unassigned',
    })[0]
    fireEvent.click(unassigned)
    expect(
      screen.getByPlaceholderText('Search or add a name'),
    ).toBeInTheDocument()
    fireEvent.click(unassigned)
    expect(
      screen.queryByPlaceholderText('Search or add a name'),
    ).toBeNull()
  })

  it('accepts thousands separators in cell edits', () => {
    seedReceipt()
    panel()
    fireEvent.click(screen.getByText('250.00'))
    const input = screen.getByDisplayValue('250.00')
    fireEvent.change(input, { target: { value: '1,000' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(
      useReceiptStore.getState().receipt?.items[0].amount,
    ).toBe(1000)
  })

  it('assigns an existing match from the search box', () => {
    const computed = seedReceipt()
    const ana = useReceiptStore.getState().addUser('Ana')
    if (!ana) {
      throw new Error('Expected a user.')
    }
    panel()
    const unassigned = screen.getAllByRole('button', {
      name: 'Unassigned',
    })[0]
    fireEvent.click(unassigned)
    const box = screen.getByPlaceholderText(
      'Search or add a name',
    ) as HTMLInputElement
    const form = box.closest('form') as HTMLFormElement
    fireEvent.change(box, { target: { value: 'an' } })
    fireEvent.submit(form)
    expect(
      useReceiptStore.getState().ownerOf[computed.items[0].id],
    ).toEqual([ana.id])
  })

  it('updates the row total and foots after an amount edit', () => {
    seedReceipt()
    const view = panel()
    fireEvent.click(screen.getByText('250.00'))
    const input = screen.getByDisplayValue('250.00')
    fireEvent.change(input, { target: { value: '300' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    const row = view.container.querySelector('tbody .item-row')
    expect(row?.textContent).toContain('321.00')
    const foot =
      view.container.querySelector('tfoot')?.textContent ?? ''
    expect(foot).toContain('500.00')
    expect(foot).toContain('535.00')
  })

  it('updates the row total and foots after a discount edit', () => {
    const scanned = scannedFixture()
    scanned.discountPercent = 10
    useReceiptStore
      .getState()
      .acceptResult('disc-row', processReceipt(scanned))
    const view = panel()
    fireEvent.click(screen.getByText('25.00'))
    const input = screen.getByDisplayValue('25.00')
    fireEvent.change(input, { target: { value: '30' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    const row = view.container.querySelector('tbody .item-row')
    expect(row?.textContent).toContain('239.25')
    const foot =
      view.container.querySelector('tfoot')?.textContent ?? ''
    expect(foot).toContain('50.00')
    expect(foot).toContain('435.00')
  })

  it('updates the row total and foots after a charge edit', () => {
    const scanned = scannedFixture()
    scanned.discountPercent = 10
    useReceiptStore
      .getState()
      .acceptResult('disc-sc', processReceipt(scanned))
    const view = panel()
    fireEvent.click(screen.getByText('19.44'))
    const input = screen.getByDisplayValue('19.44')
    fireEvent.change(input, { target: { value: '9' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    const row = view.container.querySelector('tbody .item-row')
    expect(row?.textContent).toContain('234.00')
    const foot =
      view.container.querySelector('tfoot')?.textContent ?? ''
    expect(foot).toContain('24.56')
    expect(foot).toContain('429.56')
  })
})

describe('ReceiptPanel compact', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(true, true)
  })

  it('keeps the item and total columns without an owner header', () => {
    seedReceipt()
    const view = panel()
    const header = Array.from(
      view.container.querySelectorAll('thead th'),
    ).map((cell) => cell.textContent ?? '')
    expect(header[0]).toBe('Item')
    expect(header).not.toContain('Owner')
  })

  it('merges the owner column into the item cell', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Ana')
    panel()
    const cell = screen.getAllByRole('button', {
      name: /^Owners for /,
    })[0]
    expect(cell).toHaveTextContent('Burger')
    expect(cell).toHaveTextContent('Ana')
  })

  it('drops the avatar owner column', () => {
    seedReceipt()
    panel()
    expect(
      screen.queryAllByRole('button', { name: 'Unassigned' }),
    ).toHaveLength(0)
  })

  it('prints the owner names under the item name', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Ana')
    panel()
    expect(screen.getByText('Ana')).toBeInTheDocument()
  })

  it('joins two owners with and', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Ana', 'Bo')
    panel()
    expect(screen.getByText('Ana and Bo')).toBeInTheDocument()
  })

  it('counts owners beyond the first two', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Ana', 'Bo', 'Cid')
    panel()
    expect(
      screen.getByText('Ana, Bo, and 1 others'),
    ).toBeInTheDocument()
  })

  it('counts every owner beyond the first two', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Ana', 'Bo', 'Cid', 'Dot', 'Eve')
    panel()
    expect(
      screen.getByText('Ana, Bo, and 3 others'),
    ).toBeInTheDocument()
  })

  it('leaves an owner name at the length limit intact', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Bartholome')
    panel()
    expect(screen.getByText('Bartholome')).toBeInTheDocument()
  })

  it('truncates a long owner name', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Bartholomew')
    panel()
    expect(screen.getByText('Bartholome…')).toBeInTheDocument()
  })

  it('offers to assign an owner when nobody owns the item', () => {
    seedReceipt()
    panel()
    expect(screen.getAllByText('+ Assign owner')).toHaveLength(3)
  })

  it('replaces the assign link with the owner once assigned', () => {
    seedReceipt()
    panel()
    fireEvent.click(
      screen.getAllByRole('button', { name: /^Owners for / })[0],
    )
    const box = screen.getByPlaceholderText(
      'Search or add a name',
    ) as HTMLInputElement
    fireEvent.change(box, { target: { value: 'ana' } })
    fireEvent.submit(box.closest('form') as HTMLFormElement)
    expect(screen.getAllByText('+ Assign owner')).toHaveLength(2)
    const cell = screen.getAllByRole('button', {
      name: /^Owners for /,
    })[0]
    expect(cell).toHaveTextContent('Ana')
  })

  it('opens the picker from the item cell', () => {
    seedReceipt()
    panel()
    fireEvent.click(
      screen.getAllByRole('button', { name: /^Owners for / })[0],
    )
    expect(
      screen.getByPlaceholderText('Search or add a name'),
    ).toBeInTheDocument()
  })
})

describe('ReceiptPanel between 600px and 800px', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(true)
  })

  it('keeps the avatar owner column', () => {
    seedReceipt()
    panel()
    expect(
      screen.getAllByRole('button', { name: 'Unassigned' }),
    ).toHaveLength(3)
    expect(
      screen.queryByRole('button', { name: /^Owners for / }),
    ).toBeNull()
  })

  it('does not merge the item cell', () => {
    const computed = seedReceipt()
    assign(computed.items[0].id, 'Ana')
    panel()
    expect(
      screen.getByRole('button', { name: 'Ana' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Owners for / }),
    ).toBeNull()
    expect(screen.queryByText('+ Assign owner')).toBeNull()
  })
})

describe('ReceiptPanel merge on resize', () => {
  beforeEach(() => {
    resetApp()
  })

  it('collapses the owner column when the viewport reaches the merge width', () => {
    seedReceipt()
    const fire = mockMergeableViewport()
    panel()
    expect(
      screen.getAllByRole('button', { name: 'Unassigned' }),
    ).toHaveLength(3)
    act(() => fire(true))
    expect(
      screen.queryAllByRole('button', { name: 'Unassigned' }),
    ).toHaveLength(0)
    expect(screen.getAllByText('+ Assign owner')).toHaveLength(3)
  })
})
