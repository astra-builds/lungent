import { describe, expect, it } from 'vitest'
import { buildTerm, cleanQuery, hasSearchableText, LUNG_SCOPE, parseParams, toSearchString } from '@/modules/research/query'
import type { SearchParams } from '@/modules/research/types'

const base: SearchParams = { q: '', topic: '', kind: 'all', free: false, from: null, to: null, sort: 'relevance', page: 1 }

describe('cleanQuery', () => {
  it('removes anything that could be query syntax', () => {
    expect(cleanQuery('asbestos AND (COPD) "x[MeSH]" : OR *')).toBe('asbestos AND COPD x MeSH OR')
    expect(cleanQuery('  radon   --  lung ')).toBe('radon -- lung')
  })
  it('limits length and word count', () => {
    expect(cleanQuery('a b c d e f g h i j k').split(' ')).toHaveLength(8)
    expect(cleanQuery('x'.repeat(500)).length).toBeLessThanOrEqual(90)
  })
  it('keeps letters from any script', () => {
    expect(cleanQuery('ফুসফুস ক্যান্সার')).toBe('ফুসফুস ক্যান্সার')
    expect(hasSearchableText('ফুসফুস')).toBe(false)
    expect(hasSearchableText('asthma')).toBe(true)
  })
})

describe('buildTerm', () => {
  it('keeps free text about the lungs without adding the scope twice', () => {
    expect(buildTerm({ ...base, q: 'lung cancer' })).toBe('(lung[tiab] AND cancer[tiab])')
  })
  it('holds unrelated text to lung topics', () => {
    expect(buildTerm({ ...base, q: 'radon' })).toBe(`(radon[tiab]) AND ${LUNG_SCOPE}`)
  })
  it('browses the lung scope when nothing is typed', () => {
    expect(buildTerm(base)).toBe(LUNG_SCOPE)
  })
  it('combines topic, type, free and years', () => {
    const term = buildTerm({ ...base, topic: 'copd', kind: 'review', free: true, from: 2020, to: null })
    expect(term).toContain('"Pulmonary Disease, Chronic Obstructive"[MeSH]')
    expect(term).toContain('Review[pt]')
    expect(term).toContain('free full text[sb]')
    expect(term).toContain('2020:3000[dp]')
  })
  it('never lets typed text escape its field tag', () => {
    const typed = buildTerm({ ...base, q: 'x" OR "y"[MeSH]' }).split(') AND (')[0]
    expect(typed).not.toContain('"')
    expect(typed).toBe('(x[tiab] AND OR[tiab] AND y[tiab] AND MeSH[tiab]')
  })
})

describe('parseParams', () => {
  it('falls back to safe defaults', () => {
    expect(parseParams(new URLSearchParams('topic=evil&kind=x&sort=y&page=-5&from=abc&to=99999'))).toEqual(base)
  })
  it('reads a valid request and swaps reversed years', () => {
    const p = parseParams(new URLSearchParams('q=asthma&topic=asthma&kind=trial&free=1&from=2022&to=2018&sort=date&page=3'))
    expect(p).toMatchObject({ q: 'asthma', topic: 'asthma', kind: 'trial', free: true, from: 2018, to: 2022, sort: 'date', page: 3 })
  })
  it('caps the page number', () => {
    expect(parseParams(new URLSearchParams('page=100000')).page).toBe(50)
  })
  it('round-trips through toSearchString', () => {
    const p: SearchParams = { q: 'copd', topic: 'copd', kind: 'review', free: true, from: 2019, to: 2024, sort: 'date', page: 2 }
    expect(parseParams(new URLSearchParams(toSearchString(p)))).toEqual(p)
  })
})
