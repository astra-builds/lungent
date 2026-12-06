// Retrieval over the curated corpus: meaning (embeddings) and words (BM25),
// fused by rank. Works from the files in the repository, so demo mode needs no
// database; Supabase pgvector takes over the vector side when configured.
import corpusFile from './corpus/corpus.json'
import vectorFile from './corpus/vectors.json'
import { normalise } from './language'
import type { CorpusChunk, CorpusSource, Passage } from './types'

export interface Corpus {
  sources: CorpusSource[]
  chunks: CorpusChunk[]
}

export interface VectorIndex {
  model: string
  ids: Record<string, string>
  vectors: Record<string, string>
}

const STOP = new Set('a an and are as at be been but by can could did do does for from had has have how i if in into is it its may me might my of on or our should so than that the their them then there these they this to was we were what when where which who why will with would you your still get got am im about also any some more most very need much many'.split(' '))

// Keyword search only reads English, so common Bangla health words are mapped
// across. Embeddings handle Bangla properly; this is for when they are down.
const BANGLA: [string, string][] = [
  ['ফুসফুস', 'lung'], ['ক্যান্সার', 'cancer'], ['ক্যানসার', 'cancer'], ['ধূমপান', 'smoking'], ['সিগারেট', 'cigarette smoking'], ['বিড়ি', 'smoking tobacco'], ['তামাক', 'tobacco'],
  ['ছাড়', 'quit quitting'], ['ঝুঁকি', 'risk'], ['কাশি', 'cough'], ['রক্ত', 'blood'], ['শ্বাস', 'breathing breath'], ['বুকে', 'chest'], ['ব্যথা', 'pain'], ['যক্ষ্মা', 'tuberculosis'], ['টিবি', 'tuberculosis'],
  ['হাঁপানি', 'asthma'], ['অ্যাজমা', 'asthma'], ['বায়ু', 'air'], ['দূষণ', 'pollution'], ['ধোঁয়া', 'smoke'], ['রান্না', 'cooking household'], ['স্ক্রিনিং', 'screening'], ['পরীক্ষা', 'test screening'],
  ['উপসর্গ', 'symptoms'], ['লক্ষণ', 'symptoms'], ['নিউমোনিয়া', 'pneumonia'], ['রেডন', 'radon'], ['অ্যাসবেস্টস', 'asbestos'], ['সিওপিডি', 'copd'], ['চিকিৎসা', 'treatment'], ['প্রতিরোধ', 'prevention'],
]

const stem = (word: string) => (word.length > 4 ? word.replace(/(?:ing|ers|er|ed|es|s)$/, '') : word)

export function tokenise(text: string): string[] {
  const clean = normalise(text)
  const mapped = BANGLA.filter(([bangla]) => clean.includes(bangla.normalize('NFC'))).map(([, english]) => english)
  return `${clean} ${mapped.join(' ')}`
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !STOP.has(word))
    .map(stem)
}

function unit(values: ArrayLike<number>): Float32Array {
  const out = Float32Array.from(values)
  const length = Math.hypot(...out) || 1
  for (let i = 0; i < out.length; i++) out[i] /= length
  return out
}

const decode = (base64: string) => unit(new Int8Array(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer))

export function createIndex(corpus: Corpus, vectorIndex: VectorIndex) {
  const sources = new Map(corpus.sources.map((s) => [s.id, s]))
  const documents = corpus.chunks.map((chunk) => {
    const source = sources.get(chunk.sourceId)!
    const words = tokenise(`${source.title} ${chunk.section} ${chunk.text}`)
    const counts = new Map<string, number>()
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1)
    const encoded = vectorIndex.vectors[vectorIndex.ids[chunk.id]]
    return { chunk, source, counts, length: words.length, vector: encoded ? decode(encoded) : null }
  })
  const average = documents.reduce((sum, d) => sum + d.length, 0) / Math.max(1, documents.length)
  const frequency = new Map<string, number>()
  for (const d of documents) for (const word of d.counts.keys()) frequency.set(word, (frequency.get(word) ?? 0) + 1)

  function search(question: string, vector: number[] | null, limit = 6): Passage[] {
    const terms = [...new Set(tokenise(question))]
    const query = vector ? unit(vector) : null
    const scored = documents.map((d) => {
      let words = 0
      let matched = 0
      for (const term of terms) {
        const count = d.counts.get(term)
        if (!count) continue
        matched++
        const rarity = Math.log(1 + (documents.length - frequency.get(term)! + 0.5) / (frequency.get(term)! + 0.5))
        words += (rarity * count * 2.2) / (count + 1.2 * (0.25 + (0.75 * d.length) / average))
      }
      let similarity: number | undefined
      if (query && d.vector && d.vector.length === query.length) {
        similarity = 0
        for (let i = 0; i < query.length; i++) similarity += query[i] * d.vector[i]
      }
      return { d, words, similarity, coverage: terms.length ? matched / terms.length : 0 }
    })

    const fused = new Map<(typeof scored)[number], number>()
    const rank = (list: typeof scored, weight: number) =>
      list.slice(0, 40).forEach((item, i) => fused.set(item, (fused.get(item) ?? 0) + weight / (20 + i)))
    rank(scored.filter((s) => s.words > 0).sort((a, b) => b.words - a.words), 1)
    rank(scored.filter((s) => s.similarity !== undefined).sort((a, b) => b.similarity! - a.similarity!), 2)

    const perSource = new Map<string, number>()
    const results: Passage[] = []
    for (const [item] of [...fused].sort((a, b) => b[1] - a[1])) {
      const used = perSource.get(item.d.source.id) ?? 0
      if (used === 2) continue // keep the answer from leaning on one document
      perSource.set(item.d.source.id, used + 1)
      results.push({ ...item.d.chunk, source: item.d.source, similarity: item.similarity, coverage: item.coverage })
      if (results.length === limit) break
    }
    return results
  }

  return { search }
}

let local: ReturnType<typeof createIndex> | null = null

export function searchLocal(question: string, vector: number[] | null, limit?: number): Passage[] {
  local ??= createIndex(corpusFile as Corpus, vectorFile as VectorIndex)
  return local.search(question, vector, limit)
}

export const EMBEDDING_MODEL = (vectorFile as VectorIndex).model
