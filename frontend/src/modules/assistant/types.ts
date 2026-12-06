// Shapes shared by the assistant's server pipeline and the page.

export type Lang = 'en' | 'bn'

export const MAX_QUESTION = 500

export interface CorpusSource {
  id: string
  kind: 'guideline' | 'review'
  title: string
  publisher: string
  url: string
  licence: string
  retrieved: string
  authors?: string
  year?: number
  doi?: string
}

export interface CorpusChunk {
  id: string
  sourceId: string
  section: string
  text: string
}

export interface Passage extends CorpusChunk {
  source: CorpusSource
  /** Cosine similarity to the question, when embeddings were available. */
  similarity?: number
  /** Share of the question's distinct search terms found in the passage. */
  coverage: number
}

export interface CitedSource {
  n: number
  title: string
  publisher: string
  url: string
  licence: string
  retrieved: string
  excerpts: string[]
}

export type RedFlag = 'blood' | 'breathing' | 'chest'

export type Boundary = 'diagnosis' | 'dosing' | 'prognosis'

export type FailureReason = 'unconfigured' | 'rate_limit' | 'quota' | 'timeout' | 'error'

export type Outcome =
  | { outcome: 'answered' }
  | { outcome: 'urgent' }
  | { outcome: 'off_topic' }
  | { outcome: 'not_covered' }
  | { outcome: 'boundary'; boundary: Boundary }
  | { outcome: 'unavailable'; reason: FailureReason }

/** One line of the newline-delimited JSON stream returned by /api/assistant. */
export type AssistantEvent =
  | { type: 'start'; lang: Lang }
  | { type: 'urgent'; flags: RedFlag[] }
  | { type: 'status'; step: 'searching' | 'checking' | 'writing' }
  | { type: 'sources'; sources: CitedSource[] }
  | { type: 'delta'; text: string }
  | ({ type: 'done' } & Outcome)
