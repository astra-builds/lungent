// Open-access paper fetching from Europe PMC (free, no key). Used to build the
// assistant's corpus; kept free of app imports so the Pulmonary Research Library
// can reuse it, and so plain Node scripts can load it directly.

const API = 'https://www.ebi.ac.uk/europepmc/webservices/rest'

/** Only licences that allow reuse with attribution (or none at all). */
export const OPEN_LICENCES = ['cc by', 'cc0'] as const
export type OpenLicence = (typeof OPEN_LICENCES)[number]

export interface Paper {
  pmcid: string
  doi?: string
  title: string
  authors: string
  journal: string
  year: number
  licence: OpenLicence
  citedBy: number
  abstract: string
  url: string
}

export interface PaperSection {
  heading: string
  text: string
}

type Fetcher = typeof fetch

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', micro: 'µ', deg: '°', ge: '≥', le: '≤',
}

export function plainText(markup: string): string {
  return markup
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (whole, name) => ENTITIES[name.toLowerCase()] ?? whole)
    .replace(/\s+/g, ' ')
    .replace(/ ([.,;:)\]])/g, '$1')
    .replace(/([([]) /g, '$1')
    .trim()
}

interface RawResult {
  pmcid?: string
  doi?: string
  title?: string
  authorString?: string
  pubYear?: string
  license?: string
  citedByCount?: number
  abstractText?: string
  journalInfo?: { journal?: { title?: string } }
}

export function toPaper(raw: RawResult): Paper | null {
  const licence = raw.license?.toLowerCase().trim()
  if (!raw.pmcid || !raw.title || !OPEN_LICENCES.includes(licence as OpenLicence)) return null
  return {
    pmcid: raw.pmcid,
    doi: raw.doi,
    title: plainText(raw.title).replace(/\.$/, ''),
    authors: raw.authorString?.replace(/\.$/, '') ?? 'Unknown authors',
    journal: raw.journalInfo?.journal?.title ?? 'Unknown journal',
    year: Number(raw.pubYear) || 0,
    licence: licence as OpenLicence,
    citedBy: raw.citedByCount ?? 0,
    abstract: plainText(raw.abstractText ?? ''),
    url: `https://europepmc.org/article/PMC/${raw.pmcid}`,
  }
}

/** Reviews with full text under CC BY or CC0, most cited first. */
export async function searchOpenReviews(
  topic: string,
  { limit = 5, sinceYear = 2019, fetcher = fetch }: { limit?: number; sinceYear?: number; fetcher?: Fetcher } = {}
): Promise<Paper[]> {
  const query = [
    topic,
    'OPEN_ACCESS:y',
    'HAS_FT:y',
    'PUB_TYPE:"review"',
    `(${OPEN_LICENCES.map((l) => `LICENSE:"${l}"`).join(' OR ')})`,
    `FIRST_PDATE:[${sinceYear}-01-01 TO 3000-01-01]`,
    'sort_cited:y',
  ].join(' AND ').replace(' AND sort_cited:y', ' sort_cited:y')
  const url = `${API}/search?${new URLSearchParams({ query, format: 'json', resultType: 'core', pageSize: String(limit * 3) })}`
  const response = await fetcher(url, { signal: AbortSignal.timeout(30_000) })
  if (!response.ok) throw new Error(`Europe PMC search failed: ${response.status}`)
  const body = (await response.json()) as { resultList?: { result?: RawResult[] } }
  return (body.resultList?.result ?? [])
    .map(toPaper)
    .filter((paper): paper is Paper => paper !== null)
    .slice(0, limit)
}

/** Top-level body sections of a JATS full-text document, without tables or figures. */
export function extractSections(xml: string): PaperSection[] {
  const body = /<body[\s>][\s\S]*<\/body>/.exec(xml)?.[0]
  if (!body) return []
  const clean = body.replace(/<(table-wrap|fig|disp-formula|supplementary-material)\b[\s\S]*?<\/\1>/g, '')
  const sections: PaperSection[] = []
  const tags = /<sec\b[^>]*>|<\/sec>/g
  let depth = 0
  let start = 0
  for (let match = tags.exec(clean); match; match = tags.exec(clean)) {
    if (match[0] !== '</sec>') {
      if (depth++ === 0) start = tags.lastIndex
    } else if (--depth === 0) {
      const inner = clean.slice(start, match.index)
      const heading = plainText(/<title>([\s\S]*?)<\/title>/.exec(inner)?.[1] ?? '')
      const text = [...inner.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)]
        .map((p) => plainText(p[1].replace(/<xref\b[^>]*ref-type="bibr"[\s\S]*?<\/xref>/g, '')))
        .join('\n')
        .replace(/ ?\[[\s,–-]*\]/g, '')
      if (heading && text) sections.push({ heading, text })
    }
  }
  return sections
}

export async function fetchSections(pmcid: string, fetcher: Fetcher = fetch): Promise<PaperSection[]> {
  if (!/^PMC\d+$/.test(pmcid)) throw new Error(`Not a PMC id: ${pmcid}`)
  const response = await fetcher(`${API}/${pmcid}/fullTextXML`, { signal: AbortSignal.timeout(60_000) })
  if (!response.ok) throw new Error(`Europe PMC full text failed: ${response.status}`)
  return extractSections(await response.text())
}

/**
 * Packs paragraphs under one heading into passages of readable size. Text is only
 * ever cut at whitespace after a sentence end, so no character is lost and
 * decimals such as 3.9 stay whole.
 */
export function splitPassages(sections: PaperSection[], max = 1100): PaperSection[] {
  const out: PaperSection[] = []
  for (const { heading, text } of sections) {
    let current = ''
    const pieces = text.split('\n').flatMap((p) => (p.length > max ? p.split(/(?<=[.!?;])\s+/) : [p]))
    for (const piece of pieces.map((p) => p.trim()).filter(Boolean)) {
      if (current && current.length + piece.length > max) {
        out.push({ heading, text: current })
        current = ''
      }
      current = current ? `${current} ${piece}` : piece
    }
    if (current.length > 90) out.push({ heading, text: current })
  }
  return out
}
