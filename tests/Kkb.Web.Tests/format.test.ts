import { describe, expect, it } from 'vitest'
import {
  formatOwners,
  formatPesos,
  formatRate,
  formatServiceChargeHeader,
} from '@src/format'
import type { User } from '@src/types'

function user(name: string, id = name): User {
  return { id, name, color: '#000000' }
}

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

describe('formatOwners', () => {
  it('returns nothing without owners', () => {
    expect(formatOwners([])).toBe('')
  })

  it('names a single owner', () => {
    expect(formatOwners([user('Ana')])).toBe('Ana')
  })

  it('joins two owners with and', () => {
    expect(formatOwners([user('Ana'), user('Bo')])).toBe('Ana and Bo')
  })

  it('counts the rest beyond two owners', () => {
    expect(
      formatOwners([user('Ana'), user('Bo'), user('Cid')]),
    ).toBe('Ana, Bo, and 1 others')
  })

  it('counts every owner beyond the first two', () => {
    expect(
      formatOwners([
        user('Ana'),
        user('Bo'),
        user('Cid'),
        user('Dot'),
        user('Eve'),
      ]),
    ).toBe('Ana, Bo, and 3 others')
  })

  it('leaves names at the limit intact', () => {
    expect(formatOwners([user('Bartholome')])).toBe('Bartholome')
  })

  it('truncates a name past the limit', () => {
    expect(formatOwners([user('Bartholomew')])).toBe('Bartholome…')
  })

  it('truncates each name independently', () => {
    expect(
      formatOwners([user('Bartholomew'), user('Maximiliano')]),
    ).toBe('Bartholome… and Maximilian…')
  })
})
