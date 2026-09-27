import type { ScannedReceipt } from '@src/types'

export async function scanReceipt(file: File): Promise<ScannedReceipt> {
  const form = new FormData()
  form.append('file', file)
  const response = await fetch('/api/receipts/scan', {
    method: 'POST',
    body: form,
  })
  if (!response.ok) {
    throw new Error(await readableError(response))
  }
  return (await response.json()) as ScannedReceipt
}

async function readableError(response: Response): Promise<string> {
  try {
    const body = await response.json()
    if (typeof body?.detail === 'string' && body.detail) {
      return body.detail
    }
  } catch (err) {
    console.warn('Scan error body unreadable', err)
  }
  return `The server could not scan this receipt (${response.status}).`
}