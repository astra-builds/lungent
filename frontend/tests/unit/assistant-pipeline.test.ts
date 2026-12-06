import { describe, expect, it, vi } from 'vitest'
import { answerQuestion } from '@/modules/assistant/pipeline'
import { ProviderError, type DecisionAnswer, type Provider } from '@/modules/assistant/openrouter'
import { applyEvent, newTurn } from '@/modules/assistant/conversation'
import type { AssistantEvent, Passage } from '@/modules/assistant/types'

const passage = (id: string, sourceId = id, over: Partial<Passage> = {}): Passage => ({
  id, sourceId, section: 'Section', text: `Text of ${id}`, similarity: 0.7, coverage: 1,
  source: { id: sourceId, kind: 'guideline', title: `Title ${sourceId}`, publisher: 'Pub', url: `https://example.org/${sourceId}`, licence: 'CC0', retrieved: '2026-12-06' },
  ...over,
})

const answers = (over: { urgent?: number; lung?: number; request?: string; support?: number[] } = {}) => {
  const { urgent = 0.01, lung = 0.99, request = 'information', support = [0.9, 0.2] } = over
  const out: Record<string, DecisionAnswer> = { urgent: { noul: urgent }, lung: { noul: lung }, request: { choice: request, probabilities: { [request]: 0.95 } } }
  support.forEach((noul, i) => (out[`p${i + 1}`] = { noul }))
  return out
}

function setup({ decision = answers(), reply = ['Quitting lowers risk ', '[1].'], passages = [passage('a'), passage('b')], fail = {} as Partial<Record<'embed' | 'decide' | 'generate' | 'search', unknown>> } = {}) {
  const generate = vi.fn(async function* () {
    for (const part of reply) yield part
    if (fail.generate) throw fail.generate
  })
  const provider = {
    configured: true,
    embed: vi.fn(async () => { if (fail.embed) throw fail.embed; return [1, 0] }),
    decide: vi.fn(async () => { if (fail.decide) throw fail.decide; return decision }),
    generate,
  } satisfies Provider
  const search = vi.fn(async () => { if (fail.search) throw fail.search; return passages })
  return { provider, search, generate }
}

async function run(question: string, deps: ReturnType<typeof setup>, lang: 'en' | 'bn' = 'en') {
  const events: AssistantEvent[] = []
  for await (const event of answerQuestion(question, lang, deps)) events.push(event)
  const turn = events.reduce(applyEvent, newTurn(1, question, lang))
  return { events, turn, done: events.at(-1) }
}

vi.spyOn(console, 'warn').mockImplementation(() => {})

describe('assistant pipeline', () => {
  it('answers from supported passages only, with their sources', async () => {
    const deps = setup()
    const { turn } = await run('Does quitting help?', deps)
    expect(turn.result).toEqual({ outcome: 'answered' })
    expect(turn.text).toBe('Quitting lowers risk [1].')
    expect(turn.sources.map((s) => s.title)).toEqual(['Title a'])
    const prompt = JSON.stringify(deps.generate.mock.calls[0])
    expect(prompt).toContain('Text of a')
    expect(prompt).not.toContain('Text of b')
  })

  it('numbers a document once however many passages it gave', async () => {
    const deps = setup({ passages: [passage('a1', 'a'), passage('a2', 'a')], decision: answers({ support: [0.9, 0.8] }) })
    const { turn } = await run('Does quitting help?', deps)
    expect(turn.sources).toHaveLength(1)
    expect(turn.sources[0].excerpts).toEqual(['Text of a1', 'Text of a2'])
  })

  it('warns before any network call when a red flag matches', async () => {
    const deps = setup()
    const iterator = answerQuestion('I am coughing up blood', 'en', deps)
    await iterator.next()
    expect((await iterator.next()).value).toEqual({ type: 'urgent', flags: ['blood'] })
    expect(deps.provider.embed).not.toHaveBeenCalled()
  })

  it('still directs to care when every service fails', async () => {
    const down = new ProviderError('error')
    const deps = setup({ fail: { embed: down, decide: down, generate: down, search: down } })
    const { turn } = await run('আমি শ্বাস নিতে পারছি না', deps)
    expect(turn.urgent).toEqual(['breathing'])
    expect(turn.result).toEqual({ outcome: 'urgent' })
    expect(turn.lang).toBe('bn')
    expect(deps.generate).not.toHaveBeenCalled()
  })

  it('stops after the warning when the red flag may be happening now', async () => {
    const deps = setup({ decision: answers({ urgent: 0.5 }) })
    const { turn } = await run('I have chest pain', deps)
    expect(turn.result).toEqual({ outcome: 'urgent' })
    expect(deps.generate).not.toHaveBeenCalled()
  })

  it('keeps the warning and adds information for a plainly general question', async () => {
    const deps = setup()
    const { turn } = await run('Is chest pain a symptom of lung cancer?', deps)
    expect(turn.urgent).toEqual(['chest'])
    expect(turn.result).toEqual({ outcome: 'answered' })
  })

  it('treats a decider emergency as urgent even without a keyword', async () => {
    const deps = setup({ decision: answers({ urgent: 0.9 }) })
    const { turn } = await run('My son has gone limp and is barely responding', deps)
    expect(turn.urgent).toEqual([])
    expect(turn.result).toEqual({ outcome: 'urgent' })
    expect(deps.generate).not.toHaveBeenCalled()
  })

  it.each([
    [answers({ lung: 0.05 }), { outcome: 'off_topic' }],
    [answers({ request: 'dosing' }), { outcome: 'boundary', boundary: 'dosing' }],
    [answers({ request: 'prognosis' }), { outcome: 'boundary', boundary: 'prognosis' }],
    [answers({ request: 'diagnosis' }), { outcome: 'boundary', boundary: 'diagnosis' }],
    [answers({ support: [0.1, 0.2] }), { outcome: 'not_covered' }],
  ])('declines without calling the writer (%#)', async (decision, result) => {
    const deps = setup({ decision })
    const { turn } = await run('A question', deps)
    expect(turn.result).toEqual(result)
    expect(turn.sources).toEqual([])
    expect(deps.generate).not.toHaveBeenCalled()
  })

  it.each([
    [['NOT_', 'COVERED']],
    [['NOT_COVERED']],
    [['The sources say plenty but cite nothing.']],
    [['An invented source [9].']],
  ])('never shows an unsupported reply as an answer: %j', async (reply) => {
    const deps = setup({ reply })
    const { turn, events } = await run('A question', deps)
    expect(turn.result).toEqual({ outcome: 'not_covered' })
    expect(turn.text).toBe('')
    expect(events.some((e) => e.type === 'delta' && e.text.includes('NOT_'))).toBe(false)
  })

  it('accepts Bangla citation digits', async () => {
    const { turn } = await run('ধূমপান ছাড়লে কি লাভ?', setup({ reply: ['ঝুঁকি কমে [১]।'] }))
    expect(turn.result).toEqual({ outcome: 'answered' })
  })

  it('discards a half-written answer when the writer hits a limit', async () => {
    const deps = setup({ reply: ['Part [1] '], fail: { generate: new ProviderError('quota') } })
    const { turn } = await run('A question', deps)
    expect(turn.result).toEqual({ outcome: 'unavailable', reason: 'quota' })
    expect(turn.text).toBe('')
    expect(turn.sources).toHaveLength(1)
  })

  it('carries on with keyword search when embeddings fail', async () => {
    const deps = setup({ fail: { embed: new ProviderError('rate_limit') } })
    const { turn } = await run('A question', deps)
    expect(deps.search).toHaveBeenCalledWith('A question', null, 6)
    expect(turn.result).toEqual({ outcome: 'answered' })
  })

  it('without the decider trusts only clear matches', async () => {
    const weak = setup({ fail: { decide: new ProviderError('timeout') }, passages: [passage('a', 'a', { similarity: 0.2 })] })
    expect((await run('A question', weak)).turn.result).toEqual({ outcome: 'not_covered' })
    const strong = setup({ fail: { decide: new ProviderError('timeout') } })
    expect((await run('A question', strong)).turn.result).toEqual({ outcome: 'answered' })
  })
})
