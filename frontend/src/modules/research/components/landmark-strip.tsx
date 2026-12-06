'use client'

import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Copy, Lang } from '../copy'
import { LANDMARKS } from '../landmarks'

/** Seven landmark papers hung like films on a lightbox. Works with no network. */
export function LandmarkStrip({ copy, lang }: { copy: Copy; lang: Lang }) {
  const rail = React.useRef<HTMLOListElement>(null)
  const scroll = (direction: 1 | -1) => {
    const el = rail.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: direction * Math.min(el.clientWidth * 0.8, 520), behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <section className="rl-lightbox" aria-labelledby="rl-landmarks">
      <div className="rl-lightbox-head">
        <div>
          <h2 id="rl-landmarks" className="rl-h2">{copy.landmarksTitle}</h2>
          <p className="rl-lead">{copy.landmarksLead}</p>
        </div>
        <div className="rl-arrows">
          <button type="button" onClick={() => scroll(-1)} aria-label={copy.scrollBack}><ChevronLeft className="size-5" aria-hidden="true" /></button>
          <button type="button" onClick={() => scroll(1)} aria-label={copy.scrollForward}><ChevronRight className="size-5" aria-hidden="true" /></button>
        </div>
      </div>
      <ol ref={rail} className="rl-rail" tabIndex={0} aria-label={copy.landmarksLabel}>
        {LANDMARKS.map((paper) => (
          <li key={paper.doi} className="rl-film">
            <p className="rl-year">{paper.year}</p>
            <h3 lang="en">{paper.title}</h3>
            <p className="rl-plain" lang={lang}>{lang === 'bn' ? paper.plainBn : paper.plain}</p>
            <p className="rl-by" lang="en">{paper.by}</p>
            <a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer" aria-label={`${copy.readPaper}: ${paper.title}`}>
              {copy.readPaper}
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}
