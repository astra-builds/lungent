import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
const searchPapers = vi.fn()
const fetchAbstract = vi.fn()
vi.mock('@/modules/research/pubmed', async (original) => ({ ...(await original<typeof import('@/modules/research/pubmed')>()), searchPapers, fetchAbstract }))
let caller: string | null = 'demo:1'
vi.mock('@/modules/assistant/access', () => ({ clientAddress: () => '9.9.9.9', signedInCaller: async () => caller }))

const get = async (qs: string, headers: Record<string, string> = {}) => {
  const { GET } = await import('@/app/api/research/route')
  return GET(new Request(`http://localhost/api/research?${qs}`, { headers }))
}

describe('GET /api/research', () => {
  beforeEach(() => {
    caller = 'demo:1'
    searchPapers.mockReset()
    fetchAbstract.mockReset()
  })

  it('rejects signed-out and cross-site callers', async () => {
    caller = null
    expect((await get('q=copd')).status).toBe(401)
    caller = 'demo:1'
    expect((await get('q=copd', { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
  })

  it('returns papers and sanitises parameters before searching', async () => {
    searchPapers.mockResolvedValue({ total: 1, page: 1, pageSize: 10, papers: [{ id: '1' }] })
    const res = await get('q=%22x%22%20OR%20copd&kind=bad&page=-3&topic=copd')
    expect(res.status).toBe(200)
    expect(searchPapers.mock.calls[0][0]).toMatchObject({ q: 'x OR copd', kind: 'all', page: 1, topic: 'copd' })
    expect((await res.json()).total).toBe(1)
  })

  it('answers repeat searches from memory', async () => {
    searchPapers.mockResolvedValue({ total: 7, page: 1, pageSize: 10, papers: [] })
    await get('q=cachedterm')
    await get('q=cachedterm')
    expect(searchPapers).toHaveBeenCalledTimes(1)
  })

  it('treats text PubMed cannot match as no results, without calling out', async () => {
    const res = await get('q=%E0%A6%AB%E0%A7%81%E0%A6%B8%E0%A6%AB%E0%A7%81%E0%A6%B8')
    expect((await res.json()).papers).toEqual([])
    expect(searchPapers).not.toHaveBeenCalled()
  })

  it('serves abstracts and refuses malformed ids', async () => {
    fetchAbstract.mockResolvedValue({ id: '123', sections: [], keywords: [] })
    expect((await get('abstract=123')).status).toBe(200)
    expect((await get('abstract=12;3')).status).toBe(400)
    expect(fetchAbstract).toHaveBeenCalledTimes(1)
  })

  it('signals an unavailable service without leaking details', async () => {
    searchPapers.mockRejectedValue(new Error('secret upstream detail'))
    const res = await get('q=failingterm')
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ error: 'unavailable' })
  })
})
