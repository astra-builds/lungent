import 'server-only'
import { clientAddress, signedInCaller } from '@/modules/assistant/access'
import { createRateLimiter } from '@/modules/assistant/rate-limit'
import { createCache } from '@/modules/research/cache'
import { fetchAbstract, searchPapers, UpstreamError } from '@/modules/research/pubmed'
import { hasSearchableText, parseParams, toSearchString } from '@/modules/research/query'
import type { AbstractResult, SearchResult } from '@/modules/research/types'

export const maxDuration = 30

const perAddress = createRateLimiter([{ limit: 40, windowMs: 60_000 }])
const everyone = createRateLimiter([{ limit: 150, windowMs: 60_000 }])
const searches = createCache<SearchResult>(10 * 60_000)
const abstracts = createCache<AbstractResult>(60 * 60_000)

const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': status === 200 ? 'private, max-age=300' : 'no-store', ...headers } })

export async function GET(request: Request) {
  // Same-origin pages send this header on their own requests.
  if (request.headers.get('sec-fetch-site') === 'cross-site') return reply({ error: 'forbidden' }, 403)
  if (!(await signedInCaller(request))) return reply({ error: 'signed_out' }, 401)

  const own = perAddress(clientAddress(request))
  const shared = own.ok ? everyone('all') : own
  if (!shared.ok) return reply({ error: 'rate_limit' }, 429, { 'Retry-After': String(shared.retryAfter) })

  const { searchParams } = new URL(request.url)
  try {
    const id = searchParams.get('abstract')
    if (id !== null) {
      if (!/^\d{1,9}$/.test(id)) return reply({ error: 'invalid' }, 400)
      const known = abstracts.get(id)
      if (known) return reply(known)
      const fresh = await fetchAbstract(id)
      abstracts.set(id, fresh)
      return reply(fresh)
    }

    const params = parseParams(searchParams)
    const rawQuery = searchParams.get('q') ?? ''
    // Text that cannot match anything in PubMed (for example Bangla script) is an honest "no results".
    if (rawQuery.trim() && !hasSearchableText(params.q)) return reply({ total: 0, page: 1, pageSize: 10, papers: [] } satisfies SearchResult)

    const key = toSearchString(params)
    const known = searches.get(key)
    if (known) return reply(known)
    const fresh = await searchPapers(params)
    searches.set(key, fresh)
    return reply(fresh)
  } catch (error) {
    console.warn(`[research] upstream failed: ${error instanceof UpstreamError ? error.status : error instanceof Error ? error.name : 'unknown'}`)
    return reply({ error: 'unavailable' }, 503)
  }
}
