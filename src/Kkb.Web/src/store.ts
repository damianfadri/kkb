import { create } from 'zustand'
import type {
  CachedReceipt,
  ComputedItem,
  ComputedReceipt,
  User,
} from '@src/types'
import { COLOR_SEED, DEFAULT_RECEIPT_TITLE } from '@src/constants'
import { deleteReceipt, saveReceipt } from '@src/cache'
import {
  applyItemEdit,
  recalculateServiceCharge as recalcServiceCharge,
} from '@src/calc'

const colorFor = (name: string): string => {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i)
    hash |= 0
  }
  const hue = (Math.abs(hash) + COLOR_SEED * 47) % 360
  return `hsl(${hue}, 25%, 50%)`
}

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

const defaultOwnerOf = (receipt: ComputedReceipt): Record<string, string[]> =>
  Object.fromEntries(receipt.items.map((item) => [item.id, []]))

interface ReceiptStore {
  receipt: ComputedReceipt | null
  receiptHash: string | null
  title: string
  users: User[]
  ownerOf: Record<string, string[]>
  crumpling: boolean

  hydrate: (hash: string, cached: CachedReceipt) => void
  acceptResult: (hash: string, receipt: ComputedReceipt) => void
  setTitle: (title: string) => void
  addUser: (name: string) => User | null
  removeUser: (id: string) => void
  ensureAssignment: (itemId: string, userId: string) => void
  toggleAssignment: (itemId: string, userId: string) => void
  editItem: (itemId: string, field: keyof ComputedItem, value: number) => void
  recalculateServiceCharge: (withDiscount: boolean) => void
  beginCrumple: () => void
  reset: () => void
  clearAfterDelete: () => void
}

export const useReceiptStore = create<ReceiptStore>()((set, get) => {
  const persist = () => {
    const { receipt, receiptHash, title, users, ownerOf } = get()
    if (!receiptHash || !receipt) return
    saveReceipt(receiptHash, {
      computedReceipt: receipt,
      title,
      users,
      ownerOf,
    })
  }

  return {
    receipt: null,
    receiptHash: null,
    title: DEFAULT_RECEIPT_TITLE,
    users: [],
    ownerOf: {},
    crumpling: false,

    hydrate: (hash, cached) => {
      set({
        receipt: cached.computedReceipt,
        receiptHash: hash,
        title: cached.title ?? DEFAULT_RECEIPT_TITLE,
        users: cached.users.map((user) => ({ ...user, color: colorFor(user.name) })),
        ownerOf: cached.ownerOf,
        crumpling: false,
      })
    },

    acceptResult: (hash, receipt) => {
      set({
        receipt,
        receiptHash: hash,
        title: DEFAULT_RECEIPT_TITLE,
        users: [],
        ownerOf: defaultOwnerOf(receipt),
        crumpling: false,
      })
      persist()
    },

    setTitle: (title) => {
      set({ title })
      persist()
    },

    addUser: (name) => {
      const trimmed = name.trim()
      if (!trimmed) return null
      const { users } = get()
      if (users.some((user) => user.name.toLowerCase() === trimmed.toLowerCase())) return null
      const user = { id: newId(), name: trimmed, color: colorFor(trimmed) }
      set({ users: [...users, user] })
      persist()
      return user
    },

    removeUser: (id) => {
      const { users, ownerOf } = get()
      set({
        users: users.filter((user) => user.id !== id),
        ownerOf: Object.fromEntries(
          Object.entries(ownerOf).map(([itemId, userIds]) => [
            itemId,
            userIds.filter((userId) => userId !== id),
          ]),
        ),
      })
      persist()
    },

    ensureAssignment: (itemId, userId) => {
      const { ownerOf } = get()
      const current = ownerOf[itemId] ?? []
      if (current.includes(userId)) return
      set({ ownerOf: { ...ownerOf, [itemId]: [...current, userId] } })
      persist()
    },

    toggleAssignment: (itemId, userId) => {
      const { ownerOf } = get()
      const current = ownerOf[itemId] ?? []
      const next = current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId]
      set({ ownerOf: { ...ownerOf, [itemId]: next } })
      persist()
    },

    editItem: (itemId, field, value) => {
      const { receipt } = get()
      if (!receipt) return
      set({ receipt: applyItemEdit(receipt, itemId, field, value) })
      persist()
    },

    recalculateServiceCharge: (withDiscount) => {
      const { receipt } = get()
      if (!receipt) return
      set({ receipt: recalcServiceCharge(receipt, withDiscount) })
      persist()
    },

    beginCrumple: () => set({ crumpling: true }),

    reset: () =>
      set({
        receipt: null,
        receiptHash: null,
        title: DEFAULT_RECEIPT_TITLE,
        users: [],
        ownerOf: {},
        crumpling: false,
      }),

    clearAfterDelete: () => {
      const { receiptHash } = get()
      if (receiptHash) deleteReceipt(receiptHash)
      set({
        receipt: null,
        receiptHash: null,
        title: DEFAULT_RECEIPT_TITLE,
        users: [],
        ownerOf: {},
        crumpling: false,
      })
    },
  }
})