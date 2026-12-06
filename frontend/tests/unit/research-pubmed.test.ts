import { describe, expect, it } from 'vitest'
import { fetchAbstract, parseAbstract, parseSearch, searchPapers, toPaper, UpstreamError } from '@/modules/research/pubmed'
import type { SearchParams } from '@/modules/research/types'

const summary = {
  uid: '33687470',
  title: 'Screening for <i>Lung</i> Cancer: US Preventive &amp; Services Task Force Recommendation Statement.',
  authors: [{ name: 'Krist AH' }, { name: 'Davidson KW' }, { name: 'Mangione CM' }, { name: 'Barry MJ' }],
  source: 'JAMA', fulljournalname: 'JAMA', pubdate: '2021 Mar 9', volume: '325', issue: '10', pages: '962-970', pubtype: ['Journal Article', 'Review'],
  pmcrefcount: 1200, articleids: [{ idtype: 'pubmed', value: '33687470' }, { idtype: 'doi', value: '10.1001/jama.2021.1117' }, { idtype: 'pmc', value: 'PMC1' }],
}

describe('toPaper', () => {
  it('cleans markup and builds a citation', () => {
    const p = toPaper(summary)!
    expect(p.title).toBe('Screening for Lung Cancer: US Preventive & Services Task Force Recommendation Statement')
    expect(p.authors).toBe('Krist AH, Davidson KW, Mangione CM, et al.')
    expect(p).toMatchObject({ year: 2021, free: true, doi: '10.1001/jama.2021.1117', citedBy: 1200, types: ['Review'] })
    expect(p.citation).toContain('JAMA. 2021;325(10):962-970.')
    expect(p.citation).toContain('doi:10.1001/jama.2021.1117')
    expect(p.url).toBe('https://pubmed.ncbi.nlm.nih.gov/33687470/')
  })
  it('skips records without a title and tolerates missing fields', () => {
    expect(toPaper({ uid: '1' })).toBeNull()
    expect(toPaper({ uid: '2', title: 'Only a title' })).toMatchObject({ authors: 'Authors not listed', free: false, citedBy: 0, year: null })
  })
})

describe('parseSearch', () => {
  it('keeps the order of the search and ignores unknown ids', () => {
    const out = parseSearch({ esearchresult: { count: '42', idlist: ['9', '33687470'] } }, { result: { '33687470': summary } }, 2)
    expect(out.total).toBe(42)
    expect(out.page).toBe(2)
    expect(out.papers.map((p) => p.id)).toEqual(['33687470'])
  })
  it('handles an empty answer', () => {
    expect(parseSearch({}, null, 1)).toEqual({ total: 0, page: 1, pageSize: 10, papers: [] })
  })
})

describe('parseAbstract', () => {
  it('reads labelled sections, entities and keywords', () => {
    const xml = '<Abstract><AbstractText Label="BACKGROUND">Risk &lt; 5% in <i>never</i> smokers.</AbstractText><AbstractText Label="RESULTS">Fewer deaths.</AbstractText></Abstract><KeywordList><Keyword>screening</Keyword></KeywordList>'
    expect(parseAbstract(xml, '1')).toEqual({
      id: '1',
      sections: [{ label: 'BACKGROUND', text: 'Risk < 5% in never smokers.' }, { label: 'RESULTS', text: 'Fewer deaths.' }],
      keywords: ['screening'],
    })
  })
  it('returns nothing for a record without an abstract', () => {
    expect(parseAbstract('<PubmedArticle></PubmedArticle>', '1').sections).toEqual([])
  })
})

const params: SearchParams = { q: 'copd', topic: '', kind: 'all', free: false, from: null, to: null, sort: 'date', page: 3 }
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }))

describe('network calls', () => {
  it('searches then summarises, passing paging and sort', async () => {
    const urls: string[] = []
    const fetcher = ((url: string) => {
      urls.push(url)
      return url.includes('esearch') ? json({ esearchresult: { count: '5', idlist: ['33687470'] } }) : json({ result: { '33687470': summary } })
    }) as unknown as typeof fetch
    const out = await searchPapers(params, fetcher)
    expect(out.papers).toHaveLength(1)
    expect(urls[0]).toContain('retstart=20')
    expect(urls[0]).toContain('sort=pub_date')
    expect(urls[0]).toContain('tool=lungent-library')
  })
  it('skips the summary call when nothing matched', async () => {
    let calls = 0
    const fetcher = (() => (calls++, json({ esearchresult: { count: '0', idlist: [] } }))) as unknown as typeof fetch
    expect((await searchPapers(params, fetcher)).papers).toEqual([])
    expect(calls).toBe(1)
  })
  it('reports upstream failures with their status', async () => {
    const fetcher = (() => json({}, 429)) as unknown as typeof fetch
    await expect(searchPapers(params, fetcher)).rejects.toBeInstanceOf(UpstreamError)
  })
  it('refuses ids that are not PubMed numbers', async () => {
    await expect(fetchAbstract('1; DROP', (() => json({})) as unknown as typeof fetch)).rejects.toThrow()
  })
})
