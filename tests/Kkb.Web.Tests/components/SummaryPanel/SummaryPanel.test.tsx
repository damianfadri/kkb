import { act } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import SummaryPanel from '@src/components/SummaryPanel/SummaryPanel'
import { useReceiptStore } from '@src/store'
import { totalForOwner } from '@src/calc'
import { formatPesos } from '@src/format'
import {
  mockViewport,
  resetApp,
  seedReceipt,
} from '../../utils'

describe('SummaryPanel', () => {
  beforeEach(() => {
    resetApp()
    mockViewport(false)
  })

  it('invites adding people when empty', () => {
    seedReceipt()
    render(<SummaryPanel />)
    expect(screen.getByText('No one here yet.')).toBeInTheDocument()
  })

  it('shows the scan progress while the receipt loads', () => {
    render(<SummaryPanel />)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Uploading your receipt',
    )
  })

  it('shows one chip per person with their total', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    const bo = state.addUser('Bo')
    if (!ana || !bo) {
      throw new Error('Expected users.')
    }
    state.toggleAssignment(computed.items[0].id, ana.id)
    state.toggleAssignment(computed.items[1].id, bo.id)
    render(<SummaryPanel />)
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(screen.getByText('Bo')).toBeInTheDocument()
    expect(
      screen.getByText(formatPesos(computed.items[0].total)),
    ).toBeInTheDocument()
    expect(
      screen.getByText(formatPesos(computed.items[1].total)),
    ).toBeInTheDocument()
  })

  it('splits a shared item evenly between its owners', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    const bo = state.addUser('Bo')
    if (!ana || !bo) {
      throw new Error('Expected users.')
    }
    const shared = computed.items[0]
    state.ensureAssignment(shared.id, ana.id)
    state.ensureAssignment(shared.id, bo.id)
    render(<SummaryPanel />)
    const half = formatPesos(shared.total / 2)
    expect(screen.getAllByText(half)).toHaveLength(2)
  })

  it('adds a chip when a person joins after open', () => {
    seedReceipt()
    render(<SummaryPanel />)
    expect(
      screen.getByText('No one here yet.'),
    ).toBeInTheDocument()
    act(() => {
      useReceiptStore.getState().addUser('Ana')
    })
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(
      screen.queryByText('No one here yet.'),
    ).not.toBeInTheDocument()
  })

  it('removes a person on request', () => {
    seedReceipt()
    useReceiptStore.getState().addUser('Ana')
    render(<SummaryPanel />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Ana' }),
    )
    expect(screen.queryByText('Ana')).not.toBeInTheDocument()
    expect(
      useReceiptStore.getState().users,
    ).toHaveLength(0)
  })

  it('shows what each person owes', () => {
    const computed = seedReceipt()
    const state = useReceiptStore.getState()
    const ana = state.addUser('Ana')
    if (!ana) {
      throw new Error('Expected a user.')
    }
    state.toggleAssignment(computed.items[0].id, ana.id)
    render(<SummaryPanel />)
    const owed = totalForOwner(
      computed.items,
      useReceiptStore.getState().ownerOf,
      ana.id,
    )
    expect(
      screen.getByText(formatPesos(owed)),
    ).toBeInTheDocument()
  })
})
