export interface ScannedItem {
  name: string
  quantity: number
  amount: number
  discountPercent: number
}

export interface ScannedReceipt {
  serviceCharge: number
  discountPercent: number
  items: ScannedItem[]
}

export interface ExplodedItem {
  id: string
  name: string
  amount: number
  discount: number
}

export interface ExplodedReceipt {
  serviceCharge: number
  items: ExplodedItem[]
}

export interface ComputedItem {
  id: string
  name: string
  amount: number
  discount: number
  vatAmount: number
  serviceCharge: number
  total: number
}

export interface ComputedReceipt {
  grossTotal: number
  subtotal: number
  netAmount: number
  vatAmount: number
  serviceCharge: number
  serviceChargeRate: number
  total: number
  items: ComputedItem[]
}

export interface User {
  id: string
  name: string
  color: string
}

export interface CachedReceipt {
  version: number
  title: string
  computedReceipt: ComputedReceipt
  users: User[]
  ownerOf: Record<string, string[]>
}
