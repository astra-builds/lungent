// PubMed (NCBI E-utilities): free, no key needed, and fast. Pure parsers are kept
// apart from the network calls so they can be tested without a connection.
import { plainText } from '@/lib/literature/europe-pmc'
import { buildTerm, sortKey } from './query'
import { PAGE_SIZE, type AbstractResult, type Paper, type SearchParams, type SearchResult } from './types'

const BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils'
type Fetcher = typeof fetch

interface Summary {
  uid: string
  title?: string
  authors?: { name?: string }[]
  source?: string
  fulljournalname?: string
  pubdate?: string
  sortpubdate?: string
  pubtype?: string[]
  volume?: string
  issue?: string
  pages?: string
  pmcrefcount?: number | string
  articleids?: { idtype?: string; value?: string }[]
}

const yearOf = (text?: string) => {
  const year = Number.parseInt(/\b(19|20)\d{2}\b/.exec(text ?? '')?.[0] ?? '', 10)
  return Number.isFinite(year) ? year : null
}

export function toPaper(raw: Summary): Paper | null {
  if (!raw.uid || !raw.title) return null
  const ids = new Map((raw.articleids ?? []).map((id) => [id.idtype, id.value]))
  const names = (raw.authors ?? []).map((a) => plainText(a.name ?? '')).filter(Boolean)
  const authors = names.length > 3 ? `${names.slice(0, 3).join(', ')}, et al.` : names.join(', ') || 'Authors not listed'
  const title = plainText(raw.title).replace(/\.$/, '')
  const journal = plainText(raw.fulljournalname || raw.source || 'Journal not listed')
  const year = yearOf(raw.pubdate) ?? yearOf(raw.sortpubdate)
  const doi = ids.get('doi') ?? null
  const pmcid = ids.get('pmc') ?? null
  const issue = raw.issue ? `(${raw.issue})` : ''
  const where = raw.volume || raw.pages ? `;${raw.volume ?? ''}${issue}${raw.pages ? `:${raw.pages}` : ''}` : ''
  const citation = [
    `${names.slice(0, 6).join(', ')}${names.length > 6 ? ', et al' : ''}.`.replace(/^\.$/, ''),
    `${title}.`,
    `${plainText(raw.source || journal)}. ${year ?? ''}${where}.`.replace(/\s+/g, ' '),
    doi ? `doi:${doi}` : `PMID:${raw.uid}`,
  ].filter(Boolean).join(' ')
  return {
    id: raw.uid,
    title,
    authors,
    journal,
    year,
    date: plainText(raw.pubdate ?? ''),
    types: (raw.pubtype ?? []).filter((t) => t !== 'Journal Article').slice(0, 3).map(plainText),
    free: Boolean(pmcid),
    pmcid,
    doi,
    citedBy: Number(raw.pmcrefcount) || 0,
    citation,
    url: `https://pubmed.ncbi.nlm.nih.gov/${raw.uid}/`,
  }
}

export function parseSearch(esearch: unknown, esummary: unknown, page: number): SearchResult {
  const found = (esearch as { esearchresult?: { count?: string; idlist?: string[] } })?.esearchresult
  const result = (esummary as { result?: Record<string, Summary> } | null)?.result ?? {}
  const papers = (found?.idlist ?? [])
    .map((id) => result[id])
    .filter((raw): raw is Summary => Boolean(raw))
    .map(toPaper)
    .filter((paper): paper is Paper => paper !== null)
  return { total: Number(found?.count) || 0, page, pageSize: PAGE_SIZE, papers }
}

const entityDecode = (text: string) => plainText(text)

export function parseAbstract(xml: string, id: string): AbstractResult {
  const sections = [...xml.matchAll(/<AbstractText\b([^>]*)>([\s\S]*?)<\/AbstractText>/g)]
    .map((m) => ({
      label: entityDecode(/Label="([^"]*)"/.exec(m[1])?.[1] ?? ''),
      text: entityDecode(m[2]),
    }))
    .filter((s) => s.text)
  const keywords = [...xml.matchAll(/<Keyword\b[^>]*>([\s\S]*?)<\/Keyword>/g)].map((m) => entityDecode(m[1])).filter(Boolean).slice(0, 10)
  return { id, sections, keywords }
}

export class UpstreamError extends Error {
  constructor(readonly status: number) {
    super(`PubMed answered ${status}`)
  }
}

// NCBI allows three requests a second without a key. Calls leave in a single line.
let line: Promise<unknown> = Promise.resolve()
let lastCall = 0
function spaced<T>(task: () => Promise<T>): Promise<T> {
  const gap = process.env.NCBI_API_KEY ? 110 : 360
  const run = line.then(async () => {
    const wait = lastCall + gap - Date.now()
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    lastCall = Date.now()
    return task()
  })
  line = run.catch(() => undefined)
  return run
}

async function call(path: string, params: Record<string, string>, fetcher: Fetcher): Promise<Response> {
  const query = new URLSearchParams({ ...params, tool: 'lungent-library' })
  if (process.env.NCBI_API_KEY) query.set('api_key', process.env.NCBI_API_KEY)
  const response = await spaced(() => fetcher(`${BASE}/${path}?${query}`, { signal: AbortSignal.timeout(15_000) }))
  if (!response.ok) throw new UpstreamError(response.status)
  return response
}

export async function searchPapers(params: SearchParams, fetcher: Fetcher = fetch): Promise<SearchResult> {
  const term = buildTerm(params)
  const search = await (
    await call('esearch.fcgi', {
      db: 'pubmed', term, retmode: 'json', retmax: String(PAGE_SIZE), retstart: String((params.page - 1) * PAGE_SIZE), sort: sortKey(params.sort),
    }, fetcher)
  ).json()
  const ids: string[] = search?.esearchresult?.idlist ?? []
  if (!ids.length) return parseSearch(search, null, params.page)
  const summary = await (await call('esummary.fcgi', { db: 'pubmed', id: ids.join(','), retmode: 'json' }, fetcher)).json()
  return parseSearch(search, summary, params.page)
}

export async function fetchAbstract(id: string, fetcher: Fetcher = fetch): Promise<AbstractResult> {
  if (!/^\d{1,9}$/.test(id)) throw new Error('Not a PubMed id')
  const response = await call('efetch.fcgi', { db: 'pubmed', id, rettype: 'abstract', retmode: 'xml' }, fetcher)
  return parseAbstract(await response.text(), id)
}
