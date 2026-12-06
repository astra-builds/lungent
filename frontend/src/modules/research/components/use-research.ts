'use client'

import * as React from 'react'
import { parseParams, toSearchString } from '../query'
import type { AbstractResult, SearchParams, SearchResult } from '../types'

export type Status = 'loading' | 'ready' | 'error' | 'offline' | 'limit' | 'signedout'
export type AbstractState = { status: 'loading' } | { status: 'ready'; data: AbstractResult } | { status: 'error' }

// With nothing typed, the newest papers are the most useful thing to show.
const START: SearchParams = { q: '', topic: '', kind: 'all', free: false, from: null, to: null, sort: 'date', page: 1 }

export function useResearch() {
  const [params, setParams] = React.useState<SearchParams>(START)
  const [draft, setDraft] = React.useState('')
  const [booted, setBooted] = React.useState(false)
  const [status, setStatus] = React.useState<Status>('loading')
  const [result, setResult] = React.useState<SearchResult | null>(null)
  const [retryAfter, setRetryAfter] = React.useState(30)
  const [attempt, setAttempt] = React.useState(0)
  const [abstracts, setAbstracts] = React.useState<Record<string, AbstractState>>({})
  const sortChosen = React.useRef(false)
  const seen = React.useRef(new Map<string, SearchResult>())

  // The address bar is read once on arrival so a shared link reopens the same search.
  React.useEffect(() => {
    const search = new URLSearchParams(window.location.search)
    const fromUrl = parseParams(search)
    sortChosen.current = search.has('sort')
    setParams(search.size ? { ...fromUrl, sort: search.has('sort') ? fromUrl.sort : fromUrl.q ? 'relevance' : 'date' } : START)
    setDraft(fromUrl.q)
    setBooted(true)
  }, [])

  React.useEffect(() => {
    if (!booted) return
    const key = toSearchString(params)
    window.history.replaceState(null, '', key ? `?${key}` : window.location.pathname)
    const known = seen.current.get(key)
    if (known) {
      setResult(known)
      setStatus('ready')
      return
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatus('offline')
      return
    }
    const controller = new AbortController()
    setStatus('loading')
    fetch(`/api/research?${key}`, { signal: controller.signal })
      .then(async (response) => {
        if (response.ok) {
          const data = (await response.json()) as SearchResult
          seen.current.set(key, data)
          setResult(data)
          setStatus('ready')
        } else if (response.status === 429) {
          setRetryAfter(Number(response.headers.get('Retry-After')) || 30)
          setStatus('limit')
        } else if (response.status === 401) {
          setStatus('signedout')
        } else {
          setStatus('error')
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) return
        setStatus(navigator.onLine === false ? 'offline' : 'error')
      })
    return () => controller.abort()
  }, [params, booted, attempt])

  React.useEffect(() => {
    const back = () => setAttempt((n) => n + 1)
    window.addEventListener('online', back)
    return () => window.removeEventListener('online', back)
  }, [])

  const update = React.useCallback((patch: Partial<SearchParams>, resetPage = true) => {
    setParams((current) => ({ ...current, ...patch, page: resetPage ? 1 : (patch.page ?? current.page) }))
  }, [])

  const submit = React.useCallback(() => {
    const q = draft.trim()
    setParams((current) => ({ ...current, q, page: 1, sort: sortChosen.current ? current.sort : q ? 'relevance' : 'date' }))
  }, [draft])

  const reset = React.useCallback(() => {
    sortChosen.current = false
    setDraft('')
    setParams(START)
  }, [])

  const chooseSort = React.useCallback((sort: SearchParams['sort']) => {
    sortChosen.current = true
    update({ sort })
  }, [update])

  const requested = React.useRef(new Set<string>())
  const loadAbstract = React.useCallback((id: string) => {
    if (requested.current.has(id)) return
    requested.current.add(id)
    setAbstracts((now) => ({ ...now, [id]: { status: 'loading' } }))
    fetch(`/api/research?abstract=${encodeURIComponent(id)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('failed')
        const data = (await response.json()) as AbstractResult
        setAbstracts((now) => ({ ...now, [id]: { status: 'ready', data } }))
      })
      .catch(() => {
        requested.current.delete(id)
        setAbstracts((now) => ({ ...now, [id]: { status: 'error' } }))
      })
  }, [])

  const retry = React.useCallback(() => {
    setAbstracts((current) => Object.fromEntries(Object.entries(current).filter(([, v]) => v.status !== 'error')))
    setAttempt((n) => n + 1)
  }, [])

  return { params, draft, setDraft, status, result, retryAfter, abstracts, update, submit, reset, chooseSort, loadAbstract, retry }
}
