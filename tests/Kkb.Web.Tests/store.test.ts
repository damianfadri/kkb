import { beforeEach, describe, expect, it } from 'vitest'
import { useReceiptStore } from '@src/store'
import { loadReceipt, saveReceipt } from '@src/cache'
import {
  computedFixture,
  resetApp,
} from './utils'

function state() {
  return useReceiptStore.getState()
}

describe('acceptResult', () => {
  beforeEach(() => {
    resetApp()
  })

  it('stores the receipt and opens every item', () => {
    const computed = computedFixture()
    state().acceptResult('hash-one', computed)
    const next = state()
    expect(next.receiptHash).toBe('hash-one')
    expect(next.users).toEqual([])
    expect(Object.keys(next.ownerOf)).toEqual(
      computed.items.map((item) => item.id),
    )
  })

  it('persists the receipt to localStorage', () => {
    state().acceptResult('hash-two', computedFixture())
    expect(loadReceipt('hash-two')?.title).toBe(
      'Untitled Receipt',
    )
  })
})

describe('hydrate', () => {
  beforeEach(() => {
    resetApp()
  })

  it('restores a cached receipt with colors', () => {
    state().acceptResult('hash-h', computedFixture())
    const saved = loadReceipt('hash-h')
    if (!saved) {
      throw new Error('Expected a saved receipt.')
    }
    state().reset()
    state().hydrate('hash-h', {
      ...saved,
      users: [{ id: 'u', name: 'Ana', color: '' }],
    })
    expect(state().users[0].color).not.toBe('')
  })
})

describe('setTitle', () => {
  beforeEach(() => {
    resetApp()
  })

  it('updates the title and persists it', () => {
    state().acceptResult('hash-t', computedFixture())
    state().setTitle('Dinner')
    expect(state().title).toBe('Dinner')
    expect(loadReceipt('hash-t')?.title).toBe('Dinner')
  })
})

describe('addUser', () => {
  beforeEach(() => {
    resetApp()
  })

  it('trims the name', () => {
    const user = state().addUser('  Ana  ')
    expect(user?.name).toBe('Ana')
  })

  it('rejects blank names', () => {
    expect(state().addUser('   ')).toBeNull()
  })

  it('rejects duplicate names case-insensitively', () => {
    state().addUser('Ana')
    expect(state().addUser('ana')).toBeNull()
    expect(state().users).toHaveLength(1)
  })

  it('colors a name deterministically', () => {
    const first = state().addUser('Ana')?.color
    resetApp()
    const again = state().addUser('Ana')?.color
    resetApp()
    const other = state().addUser('Bo')?.color
    expect(first).toMatch(/^hsl\(\d+(\.\d+)?, 25%, 50%\)$/)
    expect(first).toBe(again)
    expect(first).not.toBe(other)
  })
})

describe('removeUser', () => {
  beforeEach(() => {
    resetApp()
  })

  it('removes the user and their assignments', () => {
    const computed = computedFixture()
    state().acceptResult('hash-r', computed)
    const user = state().addUser('Ana')
    if (!user) {
      throw new Error('Expected a user.')
    }
    state().ensureAssignment(computed.items[0].id, user.id)
    state().removeUser(user.id)
    expect(state().users).toEqual([])
    expect(
      state().ownerOf[computed.items[0].id],
    ).toEqual([])
  })
})

describe('assignments', () => {
  beforeEach(() => {
    resetApp()
  })

  it('ensures without duplicating', () => {
    const computed = computedFixture()
    state().acceptResult('hash-a', computed)
    const user = state().addUser('Ana')
    if (!user) {
      throw new Error('Expected a user.')
    }
    const itemId = computed.items[0].id
    state().ensureAssignment(itemId, user.id)
    state().ensureAssignment(itemId, user.id)
    expect(state().ownerOf[itemId]).toEqual([user.id])
  })

  it('toggles assignment off and on', () => {
    const computed = computedFixture()
    state().acceptResult('hash-g', computed)
    const user = state().addUser('Ana')
    if (!user) {
      throw new Error('Expected a user.')
    }
    const itemId = computed.items[0].id
    state().toggleAssignment(itemId, user.id)
    expect(state().ownerOf[itemId]).toEqual([user.id])
    state().toggleAssignment(itemId, user.id)
    expect(state().ownerOf[itemId]).toEqual([])
  })

  it('replaces the whole assignment list', () => {
    const computed = computedFixture()
    state().acceptResult('hash-s', computed)
    const ana = state().addUser('Ana')
    const bo = state().addUser('Bo')
    if (!ana || !bo) {
      throw new Error('Expected users.')
    }
    const itemId = computed.items[0].id
    state().setAssignment(itemId, [ana.id, bo.id, ana.id])
    expect(state().ownerOf[itemId]).toEqual([ana.id, bo.id])
    state().setAssignment(itemId, [])
    expect(state().ownerOf[itemId]).toEqual([])
  })
})

describe('editItem', () => {
  beforeEach(() => {
    resetApp()
  })

  it('recomputes the receipt after an edit', () => {
    const computed = computedFixture()
    state().acceptResult('hash-e', computed)
    const target = computed.items[0]
    state().editItem(target.id, 'amount', 999)
    expect(state().receipt?.items[0].amount).toBe(999)
  })

  it('ignores edits without a receipt', () => {
    state().editItem('nope', 'amount', 5)
    expect(state().receipt).toBeNull()
  })
})

describe('startScan', () => {
  beforeEach(() => {
    resetApp()
  })

  it('marks the receipt as scanning before data arrives', () => {
    saveReceipt('hash-s', {
      computedReceipt: computedFixture(),
      title: 'Lunch',
      users: [],
      ownerOf: {},
    })
    state().startScan('hash-s', new File(['bytes'], 'r.jpg'))
    expect(state().scanStatus).toBe('scanning')
    expect(state().receiptHash).toBe('hash-s')
    expect(state().receipt).toBeNull()
  })

  it('records a failure message', () => {
    state().reportScanError('Nope.')
    expect(state().scanStatus).toBe('failed')
    expect(state().scanError).toBe('Nope.')
  })

  it('clears the scan state on reset', () => {
    state().reportScanError('Nope.')
    state().reset()
    expect(state().scanStatus).toBe('idle')
    expect(state().scanError).toBeNull()
  })
})

describe('reset and delete', () => {
  beforeEach(() => {
    resetApp()
  })

  it('resets to an empty document', () => {
    state().acceptResult('hash-x', computedFixture())
    state().reset()
    expect(state().receipt).toBeNull()
    expect(state().receiptHash).toBeNull()
  })

  it('clears storage after delete', () => {
    state().acceptResult('hash-d', computedFixture())
    state().clearAfterDelete()
    expect(loadReceipt('hash-d')).toBeNull()
    expect(state().receipt).toBeNull()
  })

  it('recalculates the service charge', () => {
    const computed = computedFixture()
    state().acceptResult('hash-c', computed)
    state().recalculateServiceCharge(true)
    expect(state().receipt?.serviceCharge).toBe(
      computed.serviceCharge,
    )
  })
})
