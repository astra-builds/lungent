// What one question and its answer look like on the page, built up from the
// event stream. Pure, so it can be tested without a browser.
import type { AssistantEvent, CitedSource, FailureReason, Lang, Outcome, RedFlag } from './types'
import { detectRedFlags } from './red-flags'
import { answerLanguage } from './language'

export interface Turn {
  id: number
  question: string
  lang: Lang
  /** Present once the person must be sent to care. */
  urgent: RedFlag[] | null
  step: 'searching' | 'checking' | 'writing' | null
  sources: CitedSource[]
  text: string
  result: Outcome | { outcome: 'network' } | { outcome: 'signed_out' } | { outcome: 'stopped' } | null
}

export function newTurn(id: number, question: string, chosen: Lang): Turn {
  // The rules run here too, so the warning appears even with no network at all.
  const flags = detectRedFlags(question)
  return { id, question, lang: answerLanguage(question, chosen), urgent: flags.length ? flags : null, step: 'searching', sources: [], text: '', result: null }
}

export function applyEvent(turn: Turn, event: AssistantEvent): Turn {
  switch (event.type) {
    case 'start':
      return { ...turn, lang: event.lang }
    case 'urgent':
      return { ...turn, urgent: [...new Set([...(turn.urgent ?? []), ...event.flags])] }
    case 'status':
      return { ...turn, step: event.step }
    case 'sources':
      return { ...turn, sources: event.sources }
    case 'delta':
      return { ...turn, text: turn.text + event.text }
    case 'done': {
      const { type, ...result } = event
      void type
      const keepText = result.outcome === 'answered'
      const keepSources = result.outcome === 'answered' || result.outcome === 'unavailable'
      return { ...turn, step: null, result, text: keepText ? turn.text : '', sources: keepSources ? turn.sources : [] }
    }
  }
}

export const failed = (turn: Turn, result: NonNullable<Turn['result']>): Turn => ({ ...turn, step: null, text: '', sources: [], result })

export const unavailable = (reason: FailureReason) => ({ outcome: 'unavailable', reason }) as const

export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<AssistantEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const lines = buffer.split('\n')
      buffer = done ? '' : lines.pop()!
      for (const line of lines) if (line.trim()) yield JSON.parse(line) as AssistantEvent
      if (done) return
    }
  } finally {
    reader.releaseLock()
  }
}
