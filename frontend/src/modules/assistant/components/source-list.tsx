'use client'

import * as React from 'react'
import { ChevronDown, ExternalLink, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { COPY } from '../messages'
import type { CitedSource, Lang } from '../types'

/** One expanded passage. It scrolls itself into view once, when it opens. */
function Passage({
  source,
  lang,
  id,
  onClose,
}: {
  source: CitedSource
  lang: Lang
  id: string
  onClose: () => void
}) {
  const copy = COPY[lang]
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' })
  }, [])

  return (
    <div
      ref={ref}
      id={id}
      className="ai-message mt-3 space-y-3 rounded-2xl border border-border/80 bg-muted/45 p-3 sm:p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1" lang="en">
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline font-semibold text-foreground underline decoration-primary/40 underline-offset-4 [overflow-wrap:anywhere] hover:decoration-primary"
          >
            {source.title}
            <ExternalLink className="ml-1 inline size-3.5" aria-hidden="true" />
          </a>
          <p className="text-sm text-muted-foreground">{source.publisher}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.hidePassages}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-bold text-foreground" lang={lang}>{copy.excerpt}</p>
        <div
          className="max-h-48 space-y-2 overflow-y-auto rounded-xl bg-background/75 p-3 text-sm leading-6 text-foreground/90"
          tabIndex={0}
        >
          {source.excerpts.map((excerpt, index) => (
            <p key={index} lang="en">{excerpt}</p>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground" lang="en">
        {source.licence}. <span lang={lang}>{copy.copied}</span> {source.retrieved}.
      </p>
    </div>
  )
}

export function SourceList({ sources, lang }: { sources: CitedSource[]; lang: Lang }) {
  const copy = COPY[lang]
  const [open, setOpen] = React.useState<number | null>(null)
  const uid = React.useId()
  if (!sources.length) return null

  return (
    <section aria-label={`${copy.sourcesTitle} (${sources.length})`} className="border-t border-border/70 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-1 text-xs font-bold tracking-wide text-muted-foreground">
          {copy.sourcesTitle}
          <span aria-hidden="true" className="ml-1 font-normal">({sources.length})</span>
        </h3>
        {sources.map((source) => {
          const expanded = open === source.n
          return (
            <button
              key={source.n}
              type="button"
              aria-expanded={expanded}
              aria-controls={`${uid}-source-${source.n}`}
              aria-label={`${copy.sourceLabel(source.n)}: ${source.title}`}
              title={source.title}
              onClick={() => setOpen(expanded ? null : source.n)}
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                expanded
                  ? 'border-primary/60 bg-primary/10 text-foreground'
                  : 'border-border/80 bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-bold',
                  expanded ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'
                )}
              >
                {source.n}
              </span>
              <span lang="en" className="max-w-[11rem] truncate">{source.publisher}</span>
              <ChevronDown
                className={cn('size-3 shrink-0 transition-transform', expanded && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
          )
        })}
      </div>

      {sources
        .filter((source) => source.n === open)
        .map((source) => (
          <Passage
            key={source.n}
            source={source}
            lang={lang}
            id={`${uid}-source-${source.n}`}
            onClose={() => setOpen(null)}
          />
        ))}
    </section>
  )
}
