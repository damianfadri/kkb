import { describe, expect, it } from 'vitest'
import {
  applyItemEdit,
  explode,
  processReceipt,
  recalculateServiceCharge,
  totalForOwner,
} from '@src/calc'
import type { ScannedReceipt } from '@src/types'
import { scannedFixture } from './utils'

function singlePriced(
  amount: number,
  serviceCharge: number,
): ScannedReceipt {
  return {
    serviceCharge,
    discountPercent: 0,
    items: [
      {
        name: 'Solo',
        quantity: 1,
        amount,
        discountPercent: 0,
      },
    ],
  }
}

describe('explode', () => {
  it('splits quantity into one row per unit', () => {
    const rows = explode(scannedFixture())
    expect(rows).toHaveLength(3)
    expect(rows.map((row) => row.amount)).toEqual([
      250, 100, 100,
    ])
  })

  it('gives every row a unique id', () => {
    const ids = explode(scannedFixture()).map((row) => row.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('turns discount percent into money', () => {
    const scanned = singlePriced(100, 0)
    scanned.items[0].discountPercent = 10
    const rows = explode(scanned)
    expect(rows[0].discount).toBeCloseTo(10, 5)
  })

  it('treats zero quantity as one', () => {
    const scanned = singlePriced(100, 0)
    scanned.items[0].quantity = 0
    expect(explode(scanned)).toHaveLength(1)
  })

  it('treats a missing amount as zero', () => {
    const scanned = singlePriced(Number.NaN, 0)
    expect(explode(scanned)[0].amount).toBe(0)
  })
})

describe('processReceipt', () => {
  it('reconciles shares back to the charge', () => {
    const receipt = processReceipt(scannedFixture())
    const shared = receipt.items.reduce(
      (sum, item) => sum + item.serviceCharge,
      0,
    )
    expect(shared).toBeCloseTo(35, 2)
  })

  it('adds subtotal and charge into the total', () => {
    const receipt = processReceipt(scannedFixture())
    expect(receipt.total).toBeCloseTo(485, 2)
  })

  it('absorbs small drift into the last line', () => {
    const receipt = processReceipt(scannedFixture())
    const names = receipt.items.map((item) => item.name)
    expect(names).not.toContain('Drift')
  })

  it('opens a drift line when drift exceeds tolerance', () => {
    const scanned: ScannedReceipt = {
      serviceCharge: 0.05,
      discountPercent: 0,
      items: Array.from({ length: 11 }, (_, index) => ({
        name: `Item ${index}`,
        quantity: 1,
        amount: 1,
        discountPercent: 0,
      })),
    }
    const receipt = processReceipt(scanned)
    const names = receipt.items.map((item) => item.name)
    expect(names).toContain('Drift')
  })

  it('spreads a bill discount onto every item', () => {
    const scanned = scannedFixture()
    scanned.discountPercent = 10
    const receipt = processReceipt(scanned)
    for (const item of receipt.items) {
      expect(item.discount).toBeGreaterThan(0)
    }
  })

  it('stores the rate rounded to four places', () => {
    const receipt = processReceipt(scannedFixture())
    expect(receipt.serviceChargeRate).toBeCloseTo(0.0871, 4)
  })
})

describe('applyItemEdit', () => {
  it('keeps the edited amount and re-totals', () => {
    const receipt = processReceipt(scannedFixture())
    const target = receipt.items[0]
    const next = applyItemEdit(
      receipt,
      target.id,
      'amount',
      300,
    )
    expect(next.items[0].amount).toBe(300)
    expect(next.total).toBeCloseTo(
      next.subtotal + next.serviceCharge,
      2,
    )
  })

  it('recomputes vat when the amount moves', () => {
    const receipt = processReceipt(scannedFixture())
    const target = receipt.items[0]
    const next = applyItemEdit(
      receipt,
      target.id,
      'amount',
      300,
    )
    expect(next.items[0].vatAmount).not.toBe(
      target.vatAmount,
    )
  })

  it('stores a service charge edit without touching vat', () => {
    const receipt = processReceipt(scannedFixture())
    const target = receipt.items[0]
    const next = applyItemEdit(
      receipt,
      target.id,
      'serviceCharge',
      9,
    )
    expect(next.items[0].serviceCharge).toBe(9)
    expect(next.items[0].vatAmount).toBe(target.vatAmount)
  })
})

describe('recalculateServiceCharge', () => {
  it('keeps the charge total with discount', () => {
    const receipt = processReceipt(scannedFixture())
    const next = recalculateServiceCharge(receipt, true)
    expect(next.serviceCharge).toBe(receipt.serviceCharge)
  })

  it('keeps the charge total without discount', () => {
    const receipt = processReceipt(scannedFixture())
    const next = recalculateServiceCharge(receipt, false)
    expect(next.serviceCharge).toBe(receipt.serviceCharge)
  })

  it('matches recalculation with zero discount', () => {
    const receipt = processReceipt(scannedFixture())
    const withZero = recalculateServiceCharge(receipt, true)
    const without = recalculateServiceCharge(receipt, false)
    expect(
      without.items.map((item) => item.serviceCharge),
    ).toEqual(withZero.items.map((item) => item.serviceCharge))
    expect(
      without.items.map((item) => item.total),
    ).toEqual(withZero.items.map((item) => item.total))
    expect(without.serviceChargeRate).toBe(
      withZero.serviceChargeRate,
    )
  })

  it('matches on odd amounts with zero discount', () => {
    const scanned: ScannedReceipt = {
      serviceCharge: 17,
      discountPercent: 0,
      items: [
        { name: 'A', quantity: 1, amount: 333.33, discountPercent: 0 },
        { name: 'B', quantity: 2, amount: 99.99, discountPercent: 0 },
        { name: 'C', quantity: 1, amount: 0.06, discountPercent: 0 },
      ],
    }
    const receipt = processReceipt(scanned)
    const withZero = recalculateServiceCharge(receipt, true)
    const without = recalculateServiceCharge(receipt, false)
    expect(
      without.items.map((item) => item.serviceCharge),
    ).toEqual(withZero.items.map((item) => item.serviceCharge))
    expect(
      without.items.map((item) => item.total),
    ).toEqual(withZero.items.map((item) => item.total))
  })
})

describe('column totals', () => {
  it('sums every column into the receipt totals', () => {
    const receipt = processReceipt(scannedFixture())
    const gross = receipt.items.reduce(
      (sum, item) => sum + item.amount,
      0,
    )
    const discount = receipt.items.reduce(
      (sum, item) => sum + item.discount,
      0,
    )
    const vat = receipt.items.reduce(
      (sum, item) => sum + item.vatAmount,
      0,
    )
    expect(receipt.grossTotal).toBeCloseTo(gross, 5)
    expect(receipt.subtotal).toBeCloseTo(gross - discount, 5)
    expect(receipt.vatAmount).toBeCloseTo(vat, 5)
    expect(receipt.netAmount).toBeCloseTo(
      receipt.subtotal - vat,
      5,
    )
    expect(receipt.serviceCharge).toBe(35)
    expect(receipt.total).toBeCloseTo(
      receipt.subtotal + receipt.serviceCharge,
      5,
    )
  })

  it('builds each line total from its own cells', () => {
    const scanned = scannedFixture()
    scanned.discountPercent = 10
    const receipt = processReceipt(scanned)
    for (const item of receipt.items) {
      expect(item.total).toBeCloseTo(
        item.amount - item.discount + item.serviceCharge,
        2,
      )
    }
  })

  it('sums discounted columns into matching totals', () => {
    const scanned = scannedFixture()
    scanned.discountPercent = 10
    const receipt = processReceipt(scanned)
    const discount = receipt.items.reduce(
      (sum, item) => sum + item.discount,
      0,
    )
    expect(receipt.grossTotal).toBeCloseTo(450, 5)
    expect(discount).toBeCloseTo(45, 5)
    expect(receipt.subtotal).toBeCloseTo(405, 5)
    expect(receipt.serviceCharge).toBe(35)
    expect(receipt.total).toBeCloseTo(440, 5)
  })
})

describe('service charge per item', () => {
  it('gives a lone item the whole charge', () => {
    const receipt = processReceipt(singlePriced(100, 10))
    expect(receipt.items).toHaveLength(1)
    expect(receipt.items[0].serviceCharge).toBe(10)
  })

  it('shares the charge by net amount', () => {
    const receipt = processReceipt(scannedFixture())
    const nets = receipt.items.map(
      (item) => (item.amount - item.discount) / 1.12,
    )
    const netTotal = nets.reduce((sum, net) => sum + net, 0)
    receipt.items.forEach((item, index) => {
      const expected = (nets[index] * 35) / netTotal
      expect(item.serviceCharge).toBeCloseTo(expected, 1)
    })
  })

  it('shares nothing when the net total is zero', () => {
    const receipt = processReceipt(singlePriced(0, 10))
    expect(receipt.items[0].serviceCharge).toBe(0)
  })
})

describe('totalForOwner', () => {
  it('splits shared items across owners', () => {
    const receipt = processReceipt(scannedFixture())
    const first = receipt.items[0].id
    const second = receipt.items[1].id
    const ownerOf: Record<string, string[]> = {
      [first]: ['ana'],
      [second]: ['ana', 'bo'],
    }
    const ana = totalForOwner(receipt.items, ownerOf, 'ana')
    const expected =
      receipt.items[0].total + receipt.items[1].total / 2
    expect(ana).toBeCloseTo(expected, 5)
  })

  it('ignores items the user does not own', () => {
    const receipt = processReceipt(scannedFixture())
    expect(totalForOwner(receipt.items, {}, 'ana')).toBe(0)
  })
})
