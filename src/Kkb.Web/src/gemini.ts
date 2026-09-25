import { GEMINI_API_KEY, GEMINI_MODEL } from './constants'
import type { ScannedReceipt } from './types'

const BASE_URL = 'https://generativelanguage.googleapis.com'

const PROMPT = `
Analyze this receipt image. Extract every line item and the service charge.

Return ONLY a JSON object with this exact structure, no extra text:
{
  "items": [
    { "name": "Item Name", "quantity": 1, "amount": 0.00, "discount": 0 }
  ],
  "discount": 0,
  "serviceCharge": 0.00
}

Rules:
- "amount" is the VAT-inclusive total for the line (qty \u00d7 unit price as printed on the receipt).
- "discount" is a percentage off the line's VAT-inclusive amount (20 means 20%, 0 means none). If the receipt prints the discount as a peso amount, convert it to the percentage of that line's "amount".
- If a single discount percentage applies to the whole bill, set the top-level "discount" to it and leave every line's "discount" at 0.
- "quantity" is the count of that item.
- "serviceCharge" is the total service charge shown on the receipt.
- If no service charge is shown, use 0.
- Return ONLY the JSON object, no markdown formatting.
`

const toBase64 = (bytes: Uint8Array): string => {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

const stripCodeFences = (text: string): string => {
  const trimmed = text.trim()
  if (!trimmed.startsWith('```')) {
    return trimmed
  }
  return trimmed.replace(/^```[a-zA-Z]*\r?\n?/, '').replace(/```$/, '').trim()
}

function parseReceipt(text: string): ScannedReceipt {
  let json: unknown
  try {
    json = JSON.parse(stripCodeFences(text))
  } catch {
    throw new Error('Gemini returned text that was not JSON.')
  }

  const obj = json as {
    items?: Array<{ name?: string; quantity?: number; amount?: number; discount?: number }>
    discount?: number
    serviceCharge?: number
  }

  if (!Array.isArray(obj.items)) {
    throw new Error('Gemini response is missing the items list.')
  }

  return {
    serviceCharge: typeof obj.serviceCharge === 'number' ? obj.serviceCharge : 0,
    discountPercent: typeof obj.discount === 'number' ? obj.discount : 0,
    items: obj.items.map((item) => ({
      name: (item.name ?? '').trim(),
      quantity: typeof item.quantity === 'number' ? Math.floor(item.quantity) : 1,
      amount: typeof item.amount === 'number' ? item.amount : 0,
      discountPercent: typeof item.discount === 'number' ? item.discount : 0,
    })),
  }
}

export async function scanReceipt(file: File): Promise<ScannedReceipt> {
  if (!GEMINI_API_KEY) {
    throw new Error('Set VITE_GEMINI_API_KEY to scan receipts.')
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const body = {
    contents: [
      {
        parts: [
          { inlineData: { mimeType: file.type, data: toBase64(bytes) } },
          { text: PROMPT },
        ],
      },
    ],
  }

  const response = await fetch(
    `${BASE_URL}/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )

  if (!response.ok) {
    throw new Error(`Gemini could not read this receipt (${response.status}).`)
  }

  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) {
    throw new Error('Gemini returned nothing for this receipt.')
  }

  return parseReceipt(text)
}
