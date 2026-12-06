// The only file that talks to OpenRouter. Server only: it reads the API key.
// Nothing here logs a key, a question or an answer.
import type { FailureReason } from './types'

const BASE = 'https://openrouter.ai/api'

export class ProviderError extends Error {
  constructor(readonly reason: FailureReason, detail = '') {
    super(`${reason}${detail && `: ${detail}`}`)
    this.name = 'ProviderError'
  }
}

export interface ChatMessage {
  role: 'system' | 'user'
  content: string
}

export interface DecisionQuestion {
  type: 'noul' | 'choice'
  instructions: string
  criteria: Record<string, string>
}

export interface DecisionAnswer {
  noul?: number
  choice?: string
  probabilities?: Record<string, number>
}

export interface ProviderConfig {
  apiKey?: string
  llmModel?: string
  deciderModel?: string
  embedModel?: string
  fetcher?: typeof fetch
  timeouts?: { embed: number; decide: number; idle: number; total: number }
}

function failureFor(status: number, message: string): ProviderError {
  if (status === 429) return new ProviderError(/per-day|per day|daily/i.test(message) ? 'quota' : 'rate_limit')
  if (status === 402) return new ProviderError('quota')
  if (status === 401 || status === 403) return new ProviderError('unconfigured', String(status))
  if (status === 408 || status === 524) return new ProviderError('timeout')
  return new ProviderError('error', String(status))
}

export function createProvider(config: ProviderConfig = {}) {
  const {
    apiKey = process.env.OPENROUTER_API_KEY,
    llmModel = process.env.OPENROUTER_LLM_MODEL,
    deciderModel = process.env.OPENROUTER_DECIDER_MODEL,
    embedModel = process.env.OPENROUTER_EMBED_MODEL || 'nvidia/nemotron-3.5-embed-1b:free',
    fetcher = fetch,
    timeouts = { embed: 8_000, decide: 12_000, idle: 25_000, total: 55_000 },
  } = config

  async function post(path: string, body: object, signal: AbortSignal): Promise<Response> {
    if (!apiKey) throw new ProviderError('unconfigured', 'no key')
    let response: Response
    try {
      response = await fetcher(`${BASE}${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
        cache: 'no-store',
      })
    } catch {
      throw new ProviderError(signal.aborted ? 'timeout' : 'error', 'network')
    }
    if (response.ok) return response
    const detail = await response.text().catch(() => '')
    throw failureFor(response.status, detail)
  }

  async function postJson<T>(path: string, body: object, limit: number, outer?: AbortSignal): Promise<T> {
    const timer = AbortSignal.timeout(limit)
    const signal = outer ? AbortSignal.any([outer, timer]) : timer
    const response = await post(path, body, signal)
    try {
      return (await response.json()) as T
    } catch {
      throw new ProviderError(signal.aborted ? 'timeout' : 'error', 'bad body')
    }
  }

  async function embed(text: string, signal?: AbortSignal): Promise<number[]> {
    const body = await postJson<{ data?: { embedding?: number[] }[] }>('/v1/embeddings', { model: embedModel, input: [text] }, timeouts.embed, signal)
    const vector = body.data?.[0]?.embedding
    if (!vector?.length) throw new ProviderError('error', 'no embedding')
    return vector
  }

  async function decide(state: object, questions: Record<string, DecisionQuestion>, signal?: AbortSignal): Promise<Record<string, DecisionAnswer>> {
    if (!deciderModel) throw new ProviderError('unconfigured', 'no decider model')
    const body = await postJson<{ answers?: Record<string, DecisionAnswer> }>('/alpha/decisions', { model: deciderModel, state, questions }, timeouts.decide, signal)
    if (!body.answers) throw new ProviderError('error', 'no answers')
    return body.answers
  }

  /** Streams answer text. Gives up if the model stays silent or runs too long. */
  async function* generate(messages: ChatMessage[], outer?: AbortSignal): AsyncGenerator<string> {
    if (!llmModel) throw new ProviderError('unconfigured', 'no model')
    const idle = new AbortController()
    let timer = setTimeout(() => idle.abort(), timeouts.idle)
    const signal = AbortSignal.any([idle.signal, AbortSignal.timeout(timeouts.total), ...(outer ? [outer] : [])])
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
    try {
      const response = await post('/v1/chat/completions', { model: llmModel, messages, stream: true, temperature: 0.2, max_tokens: 900, reasoning: { enabled: false } }, signal)
      reader = response.body?.getReader()
      if (!reader) throw new ProviderError('error', 'no stream')
      const decoder = new TextDecoder()
      let buffer = ''
      let finished = false
      while (!finished) {
        const { value, done } = await reader.read().catch(() => {
          throw new ProviderError(signal.aborted ? 'timeout' : 'error', 'stream broke')
        })
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()!
        for (const line of lines) {
          if (!line.startsWith('data:')) continue // blank lines and keep-alive comments
          const data = line.slice(5).trim()
          if (data === '[DONE]') {
            finished = true
            break
          }
          let chunk: { error?: { code?: number; message?: string }; choices?: { delta?: { content?: string }; finish_reason?: string }[] }
          try {
            chunk = JSON.parse(data)
          } catch {
            continue
          }
          if (chunk.error) throw failureFor(Number(chunk.error.code) || 502, chunk.error.message ?? '')
          const text = chunk.choices?.[0]?.delta?.content
          if (text) {
            clearTimeout(timer)
            timer = setTimeout(() => idle.abort(), timeouts.idle)
            yield text
          }
        }
      }
    } finally {
      clearTimeout(timer)
      void reader?.cancel().catch(() => {})
    }
  }

  return { configured: Boolean(apiKey), embed, decide, generate }
}

export type Provider = ReturnType<typeof createProvider>
