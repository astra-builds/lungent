// Builds PubMed queries. Everything the reader types is reduced to plain words
// first, so no one can inject query syntax, and every query is held to lung topics.
import { MAX_PAGE, MIN_YEAR, type Kind, type SearchParams, type Sort, type TopicId, TOPIC_IDS } from './types'

/** Medical-subject headings catch tagged papers; title words catch the newest, untagged ones. */
export const LUNG_SCOPE =
  '("Lung Diseases"[MeSH] OR "Respiratory Tract Diseases"[MeSH] OR lung[ti] OR pulmonary[ti] OR respiratory[ti])'

export const TOPIC_QUERIES: Record<TopicId, string> = {
  'lung-cancer': '"Lung Neoplasms"[MeSH]',
  copd: '"Pulmonary Disease, Chronic Obstructive"[MeSH]',
  asthma: '"Asthma"[MeSH]',
  tuberculosis: '"Tuberculosis, Pulmonary"[MeSH]',
  pneumonia: '"Pneumonia"[MeSH]',
  fibrosis: '"Pulmonary Fibrosis"[MeSH]',
  'air-pollution': `"Air Pollution"[MeSH] AND ${LUNG_SCOPE}`,
  smoking: `("Smoking"[MeSH] OR "Smoking Cessation"[MeSH] OR "Tobacco Use Cessation"[MeSH]) AND ${LUNG_SCOPE}`,
  screening: '"Lung Neoplasms"[MeSH] AND ("Early Detection of Cancer"[MeSH] OR screening[ti])',
  bangladesh: `Bangladesh[MeSH] AND ${LUNG_SCOPE}`,
}

const KIND_FILTER: Record<Exclude<Kind, 'all'>, string> = {
  review: 'Review[pt]',
  trial: 'Clinical Trial[pt]',
}

/** Letters, digits and hyphens only, at most eight words. */
export function cleanQuery(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 8)
    .join(' ')
    .slice(0, 90)
}

const LUNG_WORDS = /lung|pulmon|respirat|copd|asthma|pneumo|bronch|tubercul|apnoea|apnea|emphysema|pleur/i
// PubMed indexes Latin script, so a query with no Latin letters can never match.
export const hasSearchableText = (clean: string) => /[A-Za-z]/.test(clean)

export function buildTerm(params: SearchParams): string {
  const parts: string[] = []
  const clean = cleanQuery(params.q)
  if (clean) {
    const words = clean.split(' ').map((word) => `${word}[tiab]`)
    parts.push(`(${words.join(' AND ')})`)
  }
  if (params.topic) parts.push(`(${TOPIC_QUERIES[params.topic]})`)
  // Free text on its own still has to be about the lungs.
  if (!params.topic && !(clean && LUNG_WORDS.test(clean))) parts.push(LUNG_SCOPE)
  if (params.kind !== 'all') parts.push(KIND_FILTER[params.kind])
  if (params.free) parts.push('free full text[sb]')
  if (params.from || params.to) parts.push(`${params.from ?? MIN_YEAR}:${params.to ?? 3000}[dp]`)
  return parts.join(' AND ')
}

export const sortKey = (sort: Sort) => (sort === 'date' ? 'pub_date' : 'relevance')

const KINDS = ['all', 'review', 'trial'] as const
const SORTS = ['relevance', 'date'] as const

/** Reads URL-style parameters defensively; anything odd falls back to a default. */
export function parseParams(input: URLSearchParams | Record<string, string | undefined>): SearchParams {
  const get = (key: string) => (input instanceof URLSearchParams ? input.get(key) : input[key]) ?? ''
  const thisYear = new Date().getFullYear()
  const year = (key: string) => {
    const n = Number.parseInt(get(key), 10)
    return Number.isFinite(n) && n >= MIN_YEAR && n <= thisYear ? n : null
  }
  const topic = get('topic')
  const kind = get('kind')
  const sort = get('sort')
  const page = Number.parseInt(get('page'), 10)
  let from = year('from')
  let to = year('to')
  if (from && to && from > to) [from, to] = [to, from]
  return {
    q: cleanQuery(get('q')),
    topic: (TOPIC_IDS as readonly string[]).includes(topic) ? (topic as TopicId) : '',
    kind: (KINDS as readonly string[]).includes(kind) ? (kind as Kind) : 'all',
    free: get('free') === '1',
    from,
    to,
    sort: (SORTS as readonly string[]).includes(sort) ? (sort as Sort) : 'relevance',
    page: Number.isFinite(page) ? Math.min(MAX_PAGE, Math.max(1, page)) : 1,
  }
}

export function toSearchString(params: SearchParams): string {
  const out = new URLSearchParams()
  if (params.q) out.set('q', params.q)
  if (params.topic) out.set('topic', params.topic)
  if (params.kind !== 'all') out.set('kind', params.kind)
  if (params.free) out.set('free', '1')
  if (params.from) out.set('from', String(params.from))
  if (params.to) out.set('to', String(params.to))
  if (params.sort !== 'relevance') out.set('sort', params.sort)
  if (params.page > 1) out.set('page', String(params.page))
  return out.toString()
}
