import type { User } from './types'
import { OWNER_NAME_MAX_LENGTH } from './constants'

const pesos = new Intl.NumberFormat('en-PH', {
  style: 'decimal',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPesos(value: number): string {
  return pesos.format(value)
}

export function formatRate(value: number): string {
  return `${(value * 100).toFixed(2)}%`
}

export function formatServiceChargeHeader(rate: number): string {
  return `SC (${Math.floor(rate * 100)}%)`
}

export function formatInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join('') || '?'
  )
}

export function formatOwners(owners: User[]): string {
  if (owners.length === 0) return ''
  const names = owners.map((owner) => formatOwnerName(owner.name))
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names[0]}, ${names[1]}, and ${names.length - 2} others`
}

function formatOwnerName(name: string): string {
  return name.length > OWNER_NAME_MAX_LENGTH
    ? `${name.slice(0, OWNER_NAME_MAX_LENGTH)}…`
    : name
}

export function formatTitleCase(text: string): string {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word) =>
      word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word,
    )
    .join(' ')
}