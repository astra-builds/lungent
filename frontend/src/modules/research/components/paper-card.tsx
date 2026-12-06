'use client'

import * as React from 'react'
import { BookOpen, ChevronDown, ExternalLink, Unlock } from 'lucide-react'
import type { Copy } from '../copy'
import type { Paper } from '../types'
import type { AbstractState } from './use-research'

export function AbstractView({ state, copy }: { state: AbstractState | undefined; copy: Copy }) {
  if (!state || state.status === 'loading') return <p className="rl-note" role="status">{copy.abstractLoading}</p>
  if (state.status === 'error') return <p className="rl-note">{copy.abstractError}</p>
  if (!state.data.sections.length) return <p className="rl-note">{copy.abstractMissing}</p>
  return (
    <div className="rl-abstract" lang="en">
      {state.data.sections.map((section, i) => (
        <p key={i}>
          {section.label && <strong>{section.label[0] + section.label.slice(1).toLowerCase()}. </strong>}
          {section.text}
        </p>
      ))}
    </div>
  )
}

export function PaperCard({
  paper, copy, abstract, onOpenAbstract, onDetails,
}: {
  paper: Paper
  copy: Copy
  abstract: AbstractState | undefined
  onOpenAbstract: (id: string) => void
  onDetails: (paper: Paper) => void
}) {
  const [open, setOpen] = React.useState(false)
  const regionId = React.useId()
  const toggle = () => {
    if (!open) onOpenAbstract(paper.id)
    setOpen(!open)
  }

  return (
    <article className="rl-paper">
      <h3 lang="en">
        <button type="button" onClick={() => onDetails(paper)} className="rl-title">{paper.title}</button>
      </h3>
      <p className="rl-authors" lang="en">{paper.authors}</p>
      <p className="rl-meta">
        <span lang="en">{paper.journal}</span>
        {paper.year && <span>{paper.year}</span>}
        {paper.citedBy > 0 && <span>{copy.citedBy(paper.citedBy)}</span>}
      </p>
      {(paper.free || paper.types.length > 0) && (
        <ul className="rl-badges" aria-label="Paper details">
          {paper.free && <li className="rl-free"><Unlock className="size-3.5" aria-hidden="true" />{copy.freeBadge}</li>}
          {paper.types.map((type) => <li key={type} lang="en">{type}</li>)}
        </ul>
      )}
      <div className="rl-actions">
        <button type="button" className="rl-link" aria-expanded={open} aria-controls={regionId} onClick={toggle}>
          <ChevronDown className="size-4 rl-chevron" aria-hidden="true" />
          {open ? copy.hideAbstract : copy.showAbstract}
        </button>
        <button type="button" className="rl-link" onClick={() => onDetails(paper)}>
          <BookOpen className="size-4" aria-hidden="true" />
          {copy.details}
        </button>
        <a className="rl-link" href={paper.url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="size-4" aria-hidden="true" />
          {copy.readPaper}
        </a>
      </div>
      <div id={regionId} hidden={!open}>
        {open && <AbstractView state={abstract} copy={copy} />}
      </div>
    </article>
  )
}
