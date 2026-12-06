export type Kind = 'all' | 'review' | 'trial'
export type Sort = 'relevance' | 'date'

export const TOPIC_IDS = [
  'lung-cancer', 'copd', 'asthma', 'tuberculosis', 'pneumonia', 'fibrosis',
  'air-pollution', 'smoking', 'screening', 'bangladesh',
] as const
export type TopicId = (typeof TOPIC_IDS)[number]

export interface SearchParams {
  q: string
  topic: TopicId | ''
  kind: Kind
  free: boolean
  from: number | null
  to: number | null
  sort: Sort
  page: number
}

export interface Paper {
  id: string
  title: string
  authors: string
  journal: string
  year: number | null
  date: string
  types: string[]
  free: boolean
  pmcid: string | null
  doi: string | null
  citedBy: number
  citation: string
  url: string
}

export interface SearchResult {
  total: number
  page: number
  pageSize: number
  papers: Paper[]
}

export interface AbstractResult {
  id: string
  sections: { label: string; text: string }[]
  keywords: string[]
}

export const PAGE_SIZE = 10
export const MAX_PAGE = 50
export const MIN_YEAR = 1950
