import 'server-only'
import { z } from 'zod'
import { clientAddress, sameOrigin, signedInCaller } from '@/modules/assistant/access'
import { createProvider } from '@/modules/assistant/openrouter'
import { answerQuestion } from '@/modules/assistant/pipeline'
import { createRateLimiter } from '@/modules/assistant/rate-limit'
import { answerLanguage } from '@/modules/assistant/language'
import { detectRedFlags } from '@/modules/assistant/red-flags'
import { searchPassages } from '@/modules/assistant/store'
import { ResultContextSchema } from '@/modules/assistant/result-context'
import { MAX_QUESTION, type AssistantEvent } from '@/modules/assistant/types'

export const maxDuration = 60

const Body = z.object({
  question: z.string().trim().min(2).max(MAX_QUESTION),
  locale: z.enum(['en', 'bn']).default('en'),
  context: ResultContextSchema.optional(),
})

const MAX_BYTES = 8_000
const perCaller = createRateLimiter([{ limit: 6, windowMs: 60_000 }, { limit: 40, windowMs: 3_600_000 }])
const perAddress = createRateLimiter([{ limit: 20, windowMs: 60_000 }])
// Protects the shared free-model allowance.
const everyone = createRateLimiter([{ limit: 18, windowMs: 60_000 }])

const refuse = (status: number, error: string, headers: Record<string, string> = {}) =>
  Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

function stream(events: AsyncIterable<AssistantEvent> | Iterable<AssistantEvent>, abort: AbortController) {
  const iterator = (async function* () {
    yield* events
  })()
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await iterator.next()
        if (done) controller.close()
        else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`))
      } catch (error) {
        console.warn(`[assistant] stream failed: ${error instanceof Error ? error.name : 'unknown'}`)
        if (!abort.signal.aborted) {
          controller.enqueue(encoder.encode(`${JSON.stringify({ type: 'done', outcome: 'unavailable', reason: 'error' })}\n`))
          controller.close()
        }
      }
    },
    cancel() {
      abort.abort()
    },
  })
  return new Response(body, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' },
  })
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return refuse(403, 'forbidden')
  if (!request.headers.get('content-type')?.includes('application/json')) return refuse(415, 'unsupported')
  const caller = await signedInCaller(request)
  if (!caller) return refuse(401, 'signed_out')
  const address = perAddress(clientAddress(request))
  if (!address.ok) return refuse(429, 'rate_limit', { 'Retry-After': String(address.retryAfter) })

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return refuse(413, 'too_large')
  const raw = await request.text().catch(() => '')
  if (raw.length > MAX_BYTES) return refuse(413, 'too_large')
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return refuse(400, 'invalid')
  }
  const parsed = Body.safeParse(json)
  if (!parsed.success) return refuse(400, 'invalid')
  const { question, locale, context } = parsed.data

  const abort = new AbortController()
  const own = perCaller(caller)
  const shared = own.ok ? everyone('all') : own
  if (!shared.ok) {
    const flags = detectRedFlags(question)
    // Being over the limit never holds back an emergency warning.
    if (!flags.length) return refuse(429, 'rate_limit', { 'Retry-After': String(shared.retryAfter) })
    return stream([{ type: 'start', lang: answerLanguage(question, locale) }, { type: 'urgent', flags }, { type: 'done', outcome: 'urgent' }], abort)
  }

  const signal = AbortSignal.any([request.signal, abort.signal])
  return stream(answerQuestion(question, locale, { provider: createProvider(), search: searchPassages }, signal, context), abort)
}
