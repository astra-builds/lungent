// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const jar = new Map<string, string>()
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined), getAll: () => [] }) }))
vi.spyOn(console, 'warn').mockImplementation(() => {})

const { POST } = await import('@/app/api/assistant/route')

let address = 0
const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/assistant', {
    method: 'POST',
    headers: { origin: 'http://localhost:3000', host: 'localhost:3000', 'content-type': 'application/json', 'x-real-ip': `10.0.0.${address}`, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

describe('POST /api/assistant', () => {
  beforeEach(() => {
    address++
    jar.clear()
    jar.set('lungent_auth_demo', 'true')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    vi.stubEnv('OPENROUTER_API_KEY', '')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('no network in tests') }))
  })

  it('refuses other origins and missing origins', async () => {
    expect((await POST(request({ question: 'hello' }, { origin: 'https://evil.example' }))).status).toBe(403)
    expect((await POST(request({ question: 'hello' }, { origin: '' }))).status).toBe(403)
  })

  it('refuses signed-out callers', async () => {
    jar.clear()
    expect((await POST(request({ question: 'hello' }))).status).toBe(401)
  })

  it.each([[{}], [{ question: 'a' }], [{ question: 'x'.repeat(501) }], [{ question: 'hello', locale: 'fr' }], ['not json']])('rejects bad input %#', async (body) => {
    expect((await POST(request(body))).status).toBe(400)
  })

  it('rejects oversized and non-JSON requests', async () => {
    expect((await POST(request('x'.repeat(9000)))).status).toBe(413)
    expect((await POST(request({ question: 'hello' }, { 'content-type': 'text/plain' }))).status).toBe(415)
  })

  it('streams an emergency warning with no key and no network, even when rate limited', async () => {
    let last = ''
    for (let i = 0; i < 9; i++) {
      const response = await POST(request({ question: 'I am coughing up blood' }))
      expect(response.status).toBe(200)
      last = await response.text()
    }
    expect(last).toContain('"type":"urgent"')
    expect(last).toContain('"outcome":"urgent"')
    const ordinary = await POST(request({ question: 'What is radon?' }))
    expect(ordinary.status).toBe(429)
    expect(ordinary.headers.get('retry-after')).toBeTruthy()
  })
})
