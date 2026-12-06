'use client'

import * as React from 'react'
import Link from 'next/link'
import { AlertTriangle, ExternalLink, Search, WifiOff, X } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { COPY, type Lang } from '../copy'
import { TOPIC_IDS, MAX_PAGE, type Kind, type Paper } from '../types'
import { toSearchString } from '../query'
import { LandmarkStrip } from './landmark-strip'
import { PaperCard } from './paper-card'
import { PaperDialog } from './paper-dialog'
import { useResearch } from './use-research'

const THIS_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: THIS_YEAR - 1989 }, (_, i) => THIS_YEAR - i)

export function ResearchLibrary() {
  const [lang, setLang] = React.useState<Lang>('en')
  const copy = COPY[lang]
  const r = useResearch()
  const { params, status, result } = r
  const [selected, setSelected] = React.useState<Paper | null>(null)
  const resultsTop = React.useRef<HTMLDivElement>(null)
  const firstRender = React.useRef(true)

  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (status === 'ready' && params.page > 1) resultsTop.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
  }, [status, params.page])

  const openDetails = (paper: Paper) => {
    r.loadAbstract(paper.id)
    setSelected(paper)
  }

  const total = result?.total ?? 0
  const pages = Math.min(MAX_PAGE, Math.max(1, Math.ceil(total / (result?.pageSize ?? 10))))
  const from = (params.page - 1) * (result?.pageSize ?? 10) + 1
  const to = from + (result?.papers.length ?? 1) - 1
  const narrowed = Boolean(params.q || params.topic || params.kind !== 'all' || params.free || params.from || params.to)
  const pubmedUrl = `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(params.q || (params.topic ? copy.topics[params.topic] : 'lung diseases'))}`

  const statusLine =
    status === 'loading' ? copy.loading
      : status === 'ready' && result?.papers.length ? copy.resultsFound(total, from, to)
        : ''

  return (
    <div className="rl-root" lang={lang}>
      <header className="rl-hero">
        <div className="rl-toolbar">
          <nav className="rl-tabs" aria-label={copy.tabsLabel}>
            <Link href="/library">{copy.guidesTab}</Link>
            <Link href="/library/research" aria-current="page">{copy.researchTab}</Link>
          </nav>
          <div className="rl-lang" role="group" aria-label={copy.languageLabel}>
            {([['en', 'English'], ['bn', 'বাংলা']] as const).map(([code, label]) => (
              <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)}>{label}</button>
            ))}
          </div>
        </div>
        <h1 className="rl-h1">{copy.title}</h1>
        <p className="rl-lead">{copy.lead}</p>
      </header>

      <LandmarkStrip copy={copy} lang={lang} />

      <section className="rl-search" aria-labelledby="rl-search-title">
        <h2 id="rl-search-title" className="rl-h2">{copy.searchTitle}</h2>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            r.submit()
          }}
        >
          <div className="rl-box">
            <Search className="size-6 rl-box-icon" aria-hidden="true" />
            <label className="sr-only" htmlFor="rl-q">{copy.searchLabel}</label>
            <input
              id="rl-q"
              type="search"
              value={r.draft}
              onChange={(event) => r.setDraft(event.target.value)}
              placeholder={copy.searchPlaceholder}
              autoComplete="off"
              maxLength={90}
              lang="en"
            />
            {r.draft && (
              <button type="button" className="rl-clear" aria-label={copy.clear} onClick={() => { r.setDraft(''); r.update({ q: '' }) }}>
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
            <button type="submit" className={buttonVariants({ size: 'lg' })}>{copy.search}</button>
          </div>

          <div className="rl-group" role="group" aria-label={copy.topicsLabel}>
            {TOPIC_IDS.map((id) => (
              <button key={id} type="button" className="rl-chip" aria-pressed={params.topic === id} onClick={() => r.update({ topic: params.topic === id ? '' : id })}>
                {copy.topics[id]}
              </button>
            ))}
          </div>

          <div className="rl-filters">
            <div className="rl-group" role="group" aria-label={copy.kindLabel}>
              {(['all', 'review', 'trial'] as Kind[]).map((kind) => (
                <button key={kind} type="button" className="rl-chip rl-chip-solid" aria-pressed={params.kind === kind} onClick={() => r.update({ kind })}>
                  {copy.kinds[kind]}
                </button>
              ))}
              <button type="button" className="rl-chip rl-chip-solid" aria-pressed={params.free} onClick={() => r.update({ free: !params.free })}>
                {copy.free}
              </button>
            </div>
            <div className="rl-selects">
              {([['from', copy.fromYear], ['to', copy.toYear]] as const).map(([key, label]) => (
                <label key={key}>
                  <span>{label}</span>
                  <select value={params[key] ?? ''} onChange={(event) => r.update({ [key]: event.target.value ? Number(event.target.value) : null })}>
                    <option value="">{copy.anyYear}</option>
                    {YEARS.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
              ))}
              <label>
                <span>{copy.sortLabel}</span>
                <select value={params.sort} onChange={(event) => r.chooseSort(event.target.value as 'relevance' | 'date')}>
                  <option value="relevance">{copy.sorts.relevance}</option>
                  <option value="date">{copy.sorts.date}</option>
                </select>
              </label>
            </div>
          </div>
        </form>

        <div ref={resultsTop} className="rl-results" aria-busy={status === 'loading'}>
          <p className="rl-status" role="status" aria-live="polite">{statusLine}</p>
          {status === 'ready' && !narrowed && result?.papers.length ? <p className="rl-note">{copy.latestNote}</p> : null}

          {status === 'loading' && (
            <ul className="rl-grid" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => <li key={i} className="rl-ghost"><i /><i /><i /></li>)}
            </ul>
          )}

          {status === 'ready' && result && result.papers.length > 0 && (
            <>
              <ul className="rl-grid">
                {result.papers.map((paper) => (
                  <li key={paper.id}>
                    <PaperCard paper={paper} copy={copy} abstract={r.abstracts[paper.id]} onOpenAbstract={r.loadAbstract} onDetails={openDetails} />
                  </li>
                ))}
              </ul>
              {pages > 1 && (
                <nav className="rl-pager" aria-label={copy.pageOf(params.page, pages)}>
                  <button type="button" disabled={params.page <= 1} onClick={() => r.update({ page: params.page - 1 }, false)} className={buttonVariants({ variant: 'outline' })}>{copy.previous}</button>
                  <span>{copy.pageOf(params.page, pages)}</span>
                  <button type="button" disabled={params.page >= pages} onClick={() => r.update({ page: params.page + 1 }, false)} className={buttonVariants({ variant: 'outline' })}>{copy.next}</button>
                </nav>
              )}
            </>
          )}

          {status === 'ready' && result && result.papers.length === 0 && (
            <div className="rl-state">
              <h3>{copy.noResultsTitle}</h3>
              <p>{copy.noResultsBody}</p>
              <button type="button" className={buttonVariants({ variant: 'outline' })} onClick={r.reset}>{copy.resetFilters}</button>
            </div>
          )}

          {(status === 'error' || status === 'offline' || status === 'limit' || status === 'signedout') && (
            <div className="rl-state" role="alert">
              {status === 'offline' ? <WifiOff className="size-8" aria-hidden="true" /> : <AlertTriangle className="size-8" aria-hidden="true" />}
              <h3>{{ error: copy.errorTitle, offline: copy.offlineTitle, limit: copy.limitTitle, signedout: copy.signedOutTitle }[status]}</h3>
              <p>{status === 'limit' ? copy.limitBody(r.retryAfter) : { error: copy.errorBody, offline: copy.offlineBody, signedout: copy.signedOutBody }[status]}</p>
              <div className="rl-state-actions">
                {status === 'signedout'
                  ? <Link href={`/login?redirect=${encodeURIComponent(`/library/research${toSearchString(params) ? `?${toSearchString(params)}` : ''}`)}`} className={buttonVariants({})}>{copy.signedOutTitle}</Link>
                  : <button type="button" className={buttonVariants({})} onClick={r.retry}>{copy.retry}</button>}
                {status === 'error' && (
                  <a href={pubmedUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>
                    <ExternalLink className="size-4" aria-hidden="true" />{copy.openPubmed}
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="rl-foot">
        <p>{copy.source}</p>
        <p>{copy.notAdvice}</p>
      </footer>

      <PaperDialog paper={selected} copy={copy} abstract={selected ? r.abstracts[selected.id] : undefined} onClose={() => setSelected(null)} />
    </div>
  )
}
