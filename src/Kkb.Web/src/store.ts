import { create } from 'zustand'
import type {
  CachedReceipt,
  ComputedItem,
  ComputedReceipt,
  User,
} from '@src/types'
import { COLOR_SEED, DEFAULT_RECEIPT_TITLE } from '@src/constants'
import { deleteReceipt, loadReceipt, saveReceipt } from '@src/cache'
import { scanReceipt } from '@src/api'
import {
  applyItemEdit,
  processReceipt,
  recalculateServiceCharge as recalcServiceCharge,
} from '@src/calc'
import { runViewTransition } from '@src/viewTransition'

export type ScanStatus = 'idle' | 'scanning' | 'ready' | 'failed'

const MIN_SKELETON_MS = 500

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

const emptyDocument = () => ({
  receipt: null,
  receiptHash: null,
  title: DEFAULT_RECEIPT_TITLE,
  users: [] as User[],
  ownerOf: {} as Record<string, string[]>,
})

let scanToken = 0

interface ReceiptStore {
  receipt: ComputedReceipt | null
  receiptHash: string | null
  title: string
  users: User[]
  ownerOf: Record<string, string[]>
  scanStatus: ScanStatus
  scanError: string | null

  hydrate: (hash: string, cached: CachedReceipt) => void
  acceptResult: (hash: string, receipt: ComputedReceipt) => void
  startScan: (hash: string, file: File) => void
  reportScanError: (message: string) => void
  setTitle: (title: string) => void
  addUser: (name: string) => User | null
  removeUser: (id: string) => void
  ensureAssignment: (itemId: string, userId: string) => void
  toggleAssignment: (itemId: string, userId: string) => void
  setAssignment: (itemId: string, userIds: string[]) => void
  editItem: (itemId: string, field: keyof ComputedItem, value: number) => void
  recalculateServiceCharge: (withDiscount: boolean) => void
  reset: () => void
  clearAfterDelete: () => void
}

const holdSkeleton = async (startedAt: number): Promise<void> => {
  const remaining = MIN_SKELETON_MS - (Date.now() - startedAt)
  if (remaining > 0) {
    await new Promise((resolve) => setTimeout(resolve, remaining))
  }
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

  const beginScan = (hash: string) => {
    set({
      ...emptyDocument(),
      receiptHash: hash,
      scanStatus: 'scanning',
      scanError: null,
    })
  }

  return {
    ...emptyDocument(),
    scanStatus: 'idle',
    scanError: null,

    hydrate: (hash, cached) => {
      set({
        receipt: cached.computedReceipt,
        receiptHash: hash,
        title: cached.title ?? DEFAULT_RECEIPT_TITLE,
        users: cached.users.map((user) => ({ ...user, color: colorFor(user.name) })),
        ownerOf: cached.ownerOf,
        scanStatus: 'ready',
        scanError: null,
      })
    },

    acceptResult: (hash, receipt) => {
      set({
        receipt,
        receiptHash: hash,
        title: DEFAULT_RECEIPT_TITLE,
        users: [],
        ownerOf: defaultOwnerOf(receipt),
        scanStatus: 'ready',
        scanError: null,
      })
      persist()
    },

    startScan: (hash, file) => {
      const token = ++scanToken
      beginScan(hash)
      const startedAt = Date.now()
      void (async () => {
        try {
          const cached = loadReceipt(hash)
          if (cached) {
            await holdSkeleton(startedAt)
            if (token !== scanToken) return
            runViewTransition(() => get().hydrate(hash, cached))
            return
          }
          const scanned = await scanReceipt(file)
          const computed = processReceipt(scanned)
          await holdSkeleton(startedAt)
          if (token !== scanToken) return
          runViewTransition(() => get().acceptResult(hash, computed))
        } catch (err: unknown) {
          if (token !== scanToken) return
          set({
            ...emptyDocument(),
            receiptHash: hash,
            scanStatus: 'failed',
            scanError:
              err instanceof Error ? err.message : 'Something went wrong.',
          })
        }
      })()
    },

    reportScanError: (message) => {
      scanToken++
      set({ ...emptyDocument(), scanStatus: 'failed', scanError: message })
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

    setAssignment: (itemId, userIds) => {
      const { ownerOf } = get()
      set({ ownerOf: { ...ownerOf, [itemId]: [...new Set(userIds)] } })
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

    reset: () => {
      scanToken++
      set({ ...emptyDocument(), scanStatus: 'idle', scanError: null })
    },

    clearAfterDelete: () => {
      const { receiptHash } = get()
      if (receiptHash) deleteReceipt(receiptHash)
      scanToken++
      set({ ...emptyDocument(), scanStatus: 'idle', scanError: null })
    },
  }
})
