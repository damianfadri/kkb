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