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

export function formatTitleCase(text: string): string {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word) =>
      word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word,
    )
    .join(' ')
}