import { describe, expect, it } from 'vitest'
import {
  formatPesos,
  formatRate,
  formatServiceChargeHeader,
} from '@src/format'

describe('formatPesos', () => {
  it('shows two fraction digits', () => {
    expect(formatPesos(250)).toBe('250.00')
  })

  it('shows zero as zero pesos', () => {
    expect(formatPesos(0)).toBe('0.00')
  })

  it('rounds half centavos away from zero', () => {
    expect(formatPesos(10.005)).toBe('10.01')
  })
})

describe('formatRate', () => {
  it('shows the rate as percent', () => {
    expect(formatRate(0.078)).toBe('7.80%')
  })
})

describe('formatServiceChargeHeader', () => {
  it('floors the rate to whole percent', () => {
    expect(formatServiceChargeHeader(0.078)).toBe('SC (7%)')
  })
})
