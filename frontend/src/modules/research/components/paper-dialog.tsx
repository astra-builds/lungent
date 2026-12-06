'use client'

import * as React from 'react'
import { Check, Copy as CopyIcon, ExternalLink, Unlock } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { buttonVariants } from '@/components/ui/button'
import type { Copy } from '../copy'
import type { Paper } from '../types'
import { AbstractView } from './paper-card'
import type { AbstractState } from './use-research'

export function PaperDialog({
  paper, copy, abstract, onClose,
}: {
  paper: Paper | null
  copy: Copy
  abstract: AbstractState | undefined
  onClose: () => void
}) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => setCopied(false), [paper?.id])

  if (!paper) return null
  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(paper.citation)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      // Clipboard access can be blocked; the citation is shown on the page to copy by hand.
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={paper.title}
      description={[paper.journal, paper.year].filter(Boolean).join(', ')}
      footer={
        <div className="rl-dialog-actions">
          <button type="button" onClick={copyCitation} className={buttonVariants({ variant: 'outline' })}>
            {copied ? <Check className="size-4" aria-hidden="true" /> : <CopyIcon className="size-4" aria-hidden="true" />}
            {copied ? copy.copied : copy.copyCitation}
          </button>
          {paper.pmcid && (
            <a href={`https://pmc.ncbi.nlm.nih.gov/articles/${paper.pmcid}/`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>
              <Unlock className="size-4" aria-hidden="true" />
              {copy.openFull}
            </a>
          )}
          {paper.doi && (
            <a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>
              <ExternalLink className="size-4" aria-hidden="true" />
              {copy.openDoi}
            </a>
          )}
          <a href={paper.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({})}>
            {copy.readPaper}
          </a>
        </div>
      }
    >
      <div className="rl-dialog" lang="en">
        <p className="rl-authors">{paper.authors}</p>
        <AbstractView state={abstract} copy={copy} />
        {abstract?.status === 'ready' && abstract.data.keywords.length > 0 && (
          <p className="rl-keywords"><strong>{copy.keywords}: </strong>{abstract.data.keywords.join(', ')}</p>
        )}
        <p className="rl-citation" aria-label={copy.copyCitation}>{paper.citation}</p>
      </div>
    </Dialog>
  )
}
