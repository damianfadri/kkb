import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { scanReceipt } from '@src/api'

function jsonResponse(
  body: unknown,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), { status })
}

describe('scanReceipt', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the file and returns the scan', async () => {
    const scan = {
      serviceCharge: 10,
      discountPercent: 0,
      items: [],
    }
    const fetchMock = vi.fn(
      async (
        _input: string | URL | Request,
        _init?: RequestInit,
      ): Promise<Response> => jsonResponse(scan),
    )
    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['bytes'], 'r.jpg')
    const result = await scanReceipt(file)
    expect(result).toEqual(scan)
    expect(fetchMock).toHaveBeenCalledOnce()
    const [, init] = fetchMock.mock.calls[0]
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeInstanceOf(FormData)
  })

  it('throws the server detail message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ detail: 'Too blurry.' }, 502),
      ),
    )
    const file = new File(['bytes'], 'r.jpg')
    await expect(scanReceipt(file)).rejects.toThrow('Too blurry.')
  })

  it('falls back to status text without json', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>', { status: 502 })),
    )
    const file = new File(['bytes'], 'r.jpg')
    await expect(scanReceipt(file)).rejects.toThrow('502')
  })

  it('lets network failures propagate', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('offline')
      }),
    )
    const file = new File(['bytes'], 'r.jpg')
    await expect(scanReceipt(file)).rejects.toThrow('offline')
  })
})
