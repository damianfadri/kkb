import type {
  ComputedItem,
  ComputedReceipt,
  ExplodedItem,
  ScannedReceipt,
} from '@src/types'
import {
  AMOUNT_SCALE,
  DRIFT_LINE_NAME,
  DRIFT_TOLERANCE,
  NOISE_SCALE,
  RATE_SCALE,
  SERVICE_CHARGE_RATE_SCALE,
  VAT_RATE,
} from '@src/constants'

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

function billDiscountToItems(scanned: ScannedReceipt): ScannedReceipt {
  const rate = scanned.discountPercent
  if (!rate || rate <= 0) return scanned
  return {
    ...scanned,
    items: scanned.items.map((item) => ({
      ...item,
      discountPercent: item.discountPercent + rate,
    })),
  }
}

export function explode(scanned: ScannedReceipt): ExplodedItem[] {
  return scanned.items.flatMap((item) => {
    const qty = Math.max(1, item.quantity)
    const amount = Number.isFinite(item.amount) ? item.amount : 0
    const rate =
      Number.isFinite(item.discountPercent) ? item.discountPercent / 100 : 0
    return Array.from({ length: qty }, () => {
      const unitAmount = amount / qty
      return {
        id: newId(),
        name: item.name,
        amount: unitAmount,
        discount: unitAmount * rate,
      }
    })
  })
}

const roundAway = (value: number): number => {
  if (!Number.isFinite(value)) return 0
  return Math.sign(value) * Math.round(Math.abs(value))
}

const roundToCentavo = (value: number): number => {
  const noise = roundAway(value * Math.pow(10, NOISE_SCALE)) / Math.pow(10, NOISE_SCALE)
  return roundAway(noise * Math.pow(10, AMOUNT_SCALE)) / Math.pow(10, AMOUNT_SCALE)
}

const roundToRate = (value: number): number =>
  roundAway(value * Math.pow(10, RATE_SCALE)) / Math.pow(10, RATE_SCALE)

const roundRateDown = (value: number): number => {
  const noise = roundAway(value * Math.pow(10, NOISE_SCALE)) / Math.pow(10, NOISE_SCALE)
  return Math.floor(noise * Math.pow(10, SERVICE_CHARGE_RATE_SCALE)) /
    Math.pow(10, SERVICE_CHARGE_RATE_SCALE)
}

const vatExclusive = (amount: number): number => amount / (1 + VAT_RATE)

function compute(
  items: ExplodedItem[],
  serviceCharge: number,
): ComputedReceipt {
  const subtotalUnrounded = items.reduce((sum, item) => sum + item.amount, 0)
  const netTotal = items.reduce(
    (sum, item) => sum + vatExclusive(item.amount - item.discount),
    0,
  )

  const serviceChargeRate =
    netTotal > 0 ? serviceCharge / netTotal : 0

  const computed = items.map((item) => {
    const roundedAmount = roundToCentavo(item.amount)
    const roundedDiscount = roundToCentavo(item.discount)
    const billable = roundedAmount - roundedDiscount
    const netAmount = vatExclusive(billable)
    const roundedVat = roundToCentavo(billable - netAmount)
    const roundedShare = roundToCentavo(netAmount * serviceChargeRate)

    return {
      id: item.id,
      name: item.name,
      amount: roundedAmount,
      discount: roundedDiscount,
      vatAmount: roundedVat,
      serviceCharge: roundedShare,
      total: billable + roundedShare,
    }
  })

  const amountDrift = roundToCentavo(subtotalUnrounded) -
    computed.reduce((sum, item) => sum + item.amount, 0)

  if (amountDrift !== 0) {
    const last = computed[computed.length - 1]
    last.amount = roundToCentavo(last.amount + amountDrift)
    last.total = roundToCentavo(last.amount - last.discount + last.serviceCharge)
  }

  const drift = roundToCentavo(serviceCharge) -
    computed.reduce((sum, item) => sum + item.serviceCharge, 0)

  if (drift === 0) {
    return finalize(serviceCharge, computed, serviceChargeRate)
  }

  if (Math.abs(drift) < DRIFT_TOLERANCE) {
    const last = computed[computed.length - 1]
    last.serviceCharge = roundToCentavo(last.serviceCharge + drift)
    last.total = roundToCentavo(last.amount - last.discount + last.serviceCharge)
    return finalize(serviceCharge, computed, serviceChargeRate)
  }

  computed.push({
    id: `${DRIFT_LINE_NAME}-${computed.length}`,
    name: DRIFT_LINE_NAME,
    amount: 0,
    discount: 0,
    vatAmount: 0,
    serviceCharge: drift,
    total: drift,
  })

  return finalize(serviceCharge, computed, serviceChargeRate)
}

function finalize(
  serviceCharge: number,
  items: ComputedItem[],
  serviceChargeRate: number,
): ComputedReceipt {
  const grossTotal = items.reduce((sum, item) => sum + item.amount, 0)
  const subtotal = items.reduce(
    (sum, item) => sum + (item.amount - item.discount),
    0,
  )
  const vatAmount = items.reduce((sum, item) => sum + item.vatAmount, 0)

  return {
    grossTotal,
    subtotal,
    netAmount: subtotal - vatAmount,
    vatAmount,
    serviceCharge,
    serviceChargeRate: roundToRate(serviceChargeRate),
    total: subtotal + serviceCharge,
    items,
  }
}

export function computeReceipt(
  items: ExplodedItem[],
  serviceCharge: number,
): ComputedReceipt {
  return compute(items, serviceCharge)
}

export function processReceipt(scanned: ScannedReceipt): ComputedReceipt {
  return compute(explode(billDiscountToItems(scanned)), scanned.serviceCharge)
}

function redistributeServiceCharge(
  serviceCharge: number,
  items: ComputedItem[],
): ComputedReceipt {
  const withVat: ComputedItem[] = items.map((item) => {
    const billable = item.amount - item.discount
    const netAmount = vatExclusive(billable)
    return {
      ...item,
      vatAmount: roundToCentavo(billable - netAmount),
    }
  })

  const netTotal = withVat.reduce(
    (sum, item) => sum + vatExclusive(item.amount - item.discount),
    0,
  )
  const rate = netTotal > 0 ? serviceCharge / netTotal : 0

  const computed: ComputedItem[] = withVat.map((item) => {
    const billable = item.amount - item.discount
    const roundedShare = roundToCentavo(vatExclusive(billable) * rate)
    return {
      ...item,
      serviceCharge: roundedShare,
      total: roundToCentavo(billable + roundedShare),
    }
  })

  const drift = roundToCentavo(serviceCharge) -
    computed.reduce((sum, item) => sum + item.serviceCharge, 0)

  if (drift === 0) {
    return finalize(serviceCharge, computed, rate)
  }

  if (Math.abs(drift) < DRIFT_TOLERANCE) {
    const last = computed[computed.length - 1]
    last.serviceCharge = roundToCentavo(last.serviceCharge + drift)
    last.total = roundToCentavo(last.amount - last.discount + last.serviceCharge)
    return finalize(serviceCharge, computed, rate)
  }

  computed.push({
    id: `${DRIFT_LINE_NAME}-${computed.length}`,
    name: DRIFT_LINE_NAME,
    amount: 0,
    discount: 0,
    vatAmount: 0,
    serviceCharge: drift,
    total: drift,
  })

  return finalize(serviceCharge, computed, rate)
}

export function applyItemEdit(
  receipt: ComputedReceipt,
  itemId: string,
  field: keyof ComputedItem,
  value: number,
): ComputedReceipt {
  const items = receipt.items.map((item) =>
    item.id === itemId ? { ...item, [field]: value } : item,
  )

  if (field === 'amount' || field === 'discount') {
    return redistributeServiceCharge(receipt.serviceCharge, items)
  }

  const computed: ComputedItem[] = items.map((item) => ({
    ...item,
    total: roundToCentavo(item.amount - item.discount + item.serviceCharge),
  }))
  const subtotal = computed.reduce((sum, item) => sum + (item.amount - item.discount), 0)
  const vatAmount = computed.reduce((sum, item) => sum + item.vatAmount, 0)
  const serviceCharge = computed.reduce((sum, item) => sum + item.serviceCharge, 0)
  return {
    ...receipt,
    grossTotal: computed.reduce((sum, item) => sum + item.amount, 0),
    subtotal,
    netAmount: subtotal - vatAmount,
    vatAmount,
    serviceCharge,
    total: subtotal + serviceCharge,
    items: computed,
  }
}

export function recalculateServiceCharge(
  receipt: ComputedReceipt,
  withDiscount: boolean,
): ComputedReceipt {
  const bases = receipt.items.map((item) =>
    withDiscount
      ? item.amount - item.discount - item.vatAmount
      : roundToCentavo(vatExclusive(item.amount))
  )
  const baseTotal = roundToCentavo(bases.reduce((sum, base) => sum + base, 0))
  const rate = baseTotal > 0
    ? roundRateDown(receipt.serviceCharge / baseTotal)
    : 0

  const computed: ComputedItem[] = receipt.items.map((item, index) => {
    const roundedShare = roundToCentavo(bases[index] * rate)
    return {
      ...item,
      serviceCharge: roundedShare,
      total: roundToCentavo(item.amount - item.discount + roundedShare),
    }
  })

  const drift = roundToCentavo(receipt.serviceCharge) -
    computed.reduce((sum, item) => sum + item.serviceCharge, 0)

  if (drift === 0) {
    return finalize(receipt.serviceCharge, computed, rate)
  }

  if (Math.abs(drift) < DRIFT_TOLERANCE) {
    const last = computed[computed.length - 1]
    last.serviceCharge = roundToCentavo(last.serviceCharge + drift)
    last.total = roundToCentavo(last.amount - last.discount + last.serviceCharge)
    return finalize(receipt.serviceCharge, computed, rate)
  }

  computed.push({
    id: `${DRIFT_LINE_NAME}-${computed.length}`,
    name: DRIFT_LINE_NAME,
    amount: 0,
    discount: 0,
    vatAmount: 0,
    serviceCharge: drift,
    total: drift,
  })

  return finalize(receipt.serviceCharge, computed, rate)
}

export function totalDiscount(items: ComputedItem[]): number {
  return items.reduce((sum, item) => sum + item.discount, 0)
}

export function totalForOwner(
  items: ComputedItem[],
  ownerOf: Record<string, string[]>,
  userId: string,
): number {
  return items.reduce((sum, item) => {
    const owners = ownerOf[item.id] ?? []
    return owners.includes(userId)
      ? sum + item.total / owners.length
      : sum
  }, 0)
}
