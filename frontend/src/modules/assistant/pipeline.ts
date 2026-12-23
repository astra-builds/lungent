// One question, start to finish. Safety order matters: fixed rules first, then
// the decider, and only then a model that sees nothing but vetted passages.
import { decisionRequest, readDecision, THRESHOLDS, type Decision } from './decision'
import { answerLanguage } from './language'
import { ProviderError, type Provider } from './openrouter'
import { answerPrompt, citedNumbers, citeSources, NOT_COVERED, resultPrompt } from './prompt'
import { guidanceQuery, type ResultContext } from './result-context'
import { detectRedFlags } from './red-flags'
import type { AssistantEvent, FailureReason, Lang, Passage } from './types'

export interface PipelineDeps {
  provider: Provider
  search: (question: string, vector: number[] | null, limit?: number) => Promise<Passage[]>
}

const CANDIDATES = 6
const USED = 4

const reasonFor = (error: unknown): FailureReason => (error instanceof ProviderError ? error.reason : 'error')

const report = (stage: string, error: unknown) =>
  console.warn(`[assistant] ${stage} failed: ${error instanceof Error ? error.message : 'unknown'}`)

/** Without the decider, only passages that clearly match are trusted. */
export function clearMatches(passages: Passage[]): Passage[] {
  return passages.filter((p) => (p.similarity !== undefined ? p.similarity >= 0.45 : p.coverage >= 0.5))
}

export async function* answerQuestion(
  question: string,
  chosen: Lang,
  { provider, search }: PipelineDeps,
  signal?: AbortSignal,
  context?: ResultContext
): AsyncGenerator<AssistantEvent> {
  const lang = answerLanguage(question, chosen)
  const flags = detectRedFlags(question)
  yield { type: 'start', lang }
  if (flags.length) yield { type: 'urgent', flags }

  yield { type: 'status', step: 'searching' }
  // With a result, look for guidance that fits it even when the question is vague.
  const searching = context ? `${question}. ${guidanceQuery(context)}` : question
  let vector: number[] | null = null
  try {
    vector = await provider.embed(searching, signal)
  } catch (error) {
    report('embedding', error)
  }
  let passages: Passage[] = []
  try {
    passages = await search(searching, vector, CANDIDATES)
  } catch (error) {
    report('search', error)
  }

  yield { type: 'status', step: 'checking' }
  let decision: Decision | null = null
  try {
    const { state, questions } = decisionRequest(question, passages)
    decision = readDecision(await provider.decide(state, questions, signal), passages)
  } catch (error) {
    report('decider', error)
  }

  // A red flag ends here unless the decider is confident this is a general question.
  if (flags.length && !(decision && decision.urgent < THRESHOLDS.calm)) {
    yield { type: 'done', outcome: 'urgent' }
    return
  }
  if (decision && !flags.length) {
    if (decision.urgent >= THRESHOLDS.urgent) {
      yield { type: 'urgent', flags: [] }
      yield { type: 'done', outcome: 'urgent' }
      return
    }
    // About their own result, the question is already in scope; the answer prompt keeps it there.
    if (!context && decision.lung < THRESHOLDS.lung) {
      yield { type: 'done', outcome: 'off_topic' }
      return
    }
  }
  // Explaining the score shown is not diagnosing, and the answer prompt forbids diagnosing.
  if (decision?.boundary && !(context && decision.boundary === 'diagnosis')) {
    yield { type: 'done', outcome: 'boundary', boundary: decision.boundary }
    return
  }

  const usable = (decision ? decision.supported : clearMatches(passages)).slice(0, USED)
  if (!usable.length && !context) {
    yield { type: 'done', outcome: 'not_covered' }
    return
  }
  const sources = citeSources(usable)
  yield { type: 'sources', sources }
  yield { type: 'status', step: 'writing' }

  let answer = ''
  let sent = 0
  try {
    for await (const text of provider.generate(context ? resultPrompt(question, context, sources, lang) : answerPrompt(question, sources, lang), signal)) {
      answer += text
      // Hold the opening back until it cannot be the "not covered" signal.
      const opening = answer.trimStart()
      if (!sent && (NOT_COVERED.startsWith(opening) || opening.startsWith(NOT_COVERED))) continue
      yield { type: 'delta', text: answer.slice(sent) }
      sent = answer.length
    }
  } catch (error) {
    report('answer', error)
    yield { type: 'done', outcome: 'unavailable', reason: reasonFor(error) }
    return
  }

  if (!answer.trim()) {
    yield { type: 'done', outcome: 'unavailable', reason: 'error' }
    return
  }
  // An answer that cites nothing real is not shown as an answer.
  // About a result, restating the person's own numbers needs no citation; guidance still does (the prompt asks for it).
  const cited = context || citedNumbers(answer).some((n) => n >= 1 && n <= sources.length)
  if (answer.includes(NOT_COVERED) || !cited) {
    yield { type: 'done', outcome: 'not_covered' }
    return
  }
  if (sent < answer.length) yield { type: 'delta', text: answer.slice(sent) }
  yield { type: 'done', outcome: 'answered' }
}
