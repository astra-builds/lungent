// Renders the model's light formatting as React elements. No HTML from the
// model is ever interpreted, and a citation only links if its source exists.
import * as React from 'react'
import { toAsciiDigits } from '../prompt'
import type { CitedSource, Lang } from '../types'
import { COPY } from '../messages'

const TOKEN = /(\[\s*[\d০-৯]+(?:\s*[,،]\s*[\d০-৯]+)*\s*\]|\*\*[^*]+\*\*)/g

function inline(text: string, sources: CitedSource[], lang: Lang) {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{inline(part.slice(2, -2), sources, lang)}</strong>
    if (!/^\[\s*[\d০-৯]/.test(part)) return part
    return (
      <React.Fragment key={i}>
        {toAsciiDigits(part).match(/\d+/g)!.map((digits) => {
          const source = sources.find((s) => s.n === Number(digits))
          if (!source) return null
          return (
            <a
              key={digits}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${COPY[lang].sourceLabel(source.n)}: ${source.title}`}
              title={source.title}
              className="mx-0.5 inline-flex size-6 items-center justify-center rounded-full bg-primary align-super font-sans text-[0.7rem] font-bold leading-none text-primary-foreground transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {source.n}
            </a>
          )
        })}
      </React.Fragment>
    )
  })
}

export function AnswerText({ text, sources, lang }: { text: string; sources: CitedSource[]; lang: Lang }) {
  const blocks: { list: boolean; lines: string[] }[] = []
  let open = false
  for (const line of text.split('\n')) {
    const trimmed = line.trim().replace(/^#+\s*/, '')
    if (!trimmed) {
      open = false
      continue
    }
    const list = /^[-*•]\s+/.test(trimmed)
    const last = blocks[blocks.length - 1]
    const value = list ? trimmed.replace(/^[-*•]\s+/, '') : trimmed
    if (open && last.list === list) last.lines.push(value)
    else blocks.push({ list, lines: [value] })
    open = true
  }
  return (
    <div className={lang === 'bn' ? 'space-y-3 font-sans text-[1.05rem] leading-8' : 'space-y-3 font-[family-name:var(--font-read)] text-lg leading-8'}>
      {blocks.map((block, i) =>
        block.list ? (
          <ul key={i} className="list-disc space-y-1.5 pl-5">
            {block.lines.map((line, j) => (
              <li key={j}>{inline(line, sources, lang)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(block.lines.join(' '), sources, lang)}</p>
        )
      )}
    </div>
  )
}
