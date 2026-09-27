import type { CachedReceipt } from '@src/types'

const PREFIX = 'kkb:'
const CACHE_VERSION = 4

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function fnv1aBytes(bytes: Uint8Array): string {
  let hash = 0x811c9dc5
  for (const byte of bytes) {
    hash ^= byte
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export async function hashFile(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (crypto.subtle) {
    return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
  }
  return fnv1aBytes(bytes)
}

export function saveReceipt(
  hash: string,
  data: Omit<CachedReceipt, 'version'>,
): void {
  try {
    localStorage.setItem(
      `${PREFIX}${hash}`,
      JSON.stringify({ ...data, version: CACHE_VERSION }),
    )
  } catch (err) {
    console.warn('Receipt cache save failed', err)
  }
}

export function deleteReceipt(hash: string): void {
  try {
    localStorage.removeItem(`${PREFIX}${hash}`)
  } catch (err) {
    console.warn('Receipt cache delete failed', err)
  }
}

export function loadReceipt(hash: string): CachedReceipt | null {
  try {
    const raw = localStorage.getItem(`${PREFIX}${hash}`)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as { version?: unknown }).version === CACHE_VERSION &&
      'computedReceipt' in parsed &&
      'users' in parsed &&
      'ownerOf' in parsed
    ) {
      return parsed as CachedReceipt
    }
    return null
  } catch (err) {
    console.warn('Receipt cache load failed', err)
    return null
  }
}
