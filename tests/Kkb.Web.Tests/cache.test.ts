import { beforeEach, describe, expect, it } from 'vitest'
import {
  deleteReceipt,
  hashFile,
  loadReceipt,
  saveReceipt,
} from '@src/cache'
import { computedFixture } from './utils'
import type { CachedReceipt } from '@src/types'

function payload(): Omit<CachedReceipt, 'version'> {
  return {
    title: 'Lunch',
    computedReceipt: computedFixture(),
    users: [],
    ownerOf: {},
  }
}

describe('saveReceipt and loadReceipt', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('round-trips a saved receipt', () => {
    saveReceipt('abc', payload())
    const loaded = loadReceipt('abc')
    expect(loaded?.title).toBe('Lunch')
    expect(loaded?.computedReceipt.total).toBe(
      computedFixture().total,
    )
  })

  it('returns null when nothing is saved', () => {
    expect(loadReceipt('missing')).toBeNull()
  })

  it('drops entries with a stale version', () => {
    localStorage.setItem(
      'kkb:old',
      JSON.stringify({ ...payload(), version: 1 }),
    )
    expect(loadReceipt('old')).toBeNull()
  })

  it('returns null for corrupt entries', () => {
    localStorage.setItem('kkb:bad', 'not-json{')
    expect(loadReceipt('bad')).toBeNull()
  })
})

describe('deleteReceipt', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('removes the saved entry', () => {
    saveReceipt('gone', payload())
    deleteReceipt('gone')
    expect(loadReceipt('gone')).toBeNull()
  })
})

describe('hashFile', () => {
  it('is deterministic for the same bytes', async () => {
    const first = await hashFile(new File(['rice'], 'a.jpg'))
    const second = await hashFile(new File(['rice'], 'b.jpg'))
    expect(first).toBe(second)
  })

  it('differs across contents', async () => {
    const first = await hashFile(new File(['rice'], 'a.jpg'))
    const second = await hashFile(new File(['fish'], 'a.jpg'))
    expect(first).not.toBe(second)
  })

  it('returns hex text', async () => {
    const hash = await hashFile(new File(['rice'], 'a.jpg'))
    expect(hash).toMatch(/^[0-9a-f]+$/)
  })
})
