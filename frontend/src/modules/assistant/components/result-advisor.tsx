'use client'

import * as React from 'react'
import { ArrowUp, ArrowUpRight, Lock, MessageCircleQuestion, Square, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { describeResult, SUGGESTIONS, TIER_ADVICE, type ResultContext } from '../result-context'
import { MAX_QUESTION } from '../types'
import { AssistantOrb, type OrbState } from './assistant-orb'
import { TurnView } from './turn-view'
import { useConversation } from './use-conversation'

const TONE: Record<ResultContext['tier'], string> = {
  REFER: '#ff7d96',
  REVIEW: '#ffcf93',
  'RULE-OUT': '#8ad9fa',
}

/**
 * Entry card inside the result, a floating button once it scrolls away, and a
 * side panel (bottom sheet on phones) that answers with the result in hand.
 * Nothing is sent until the person agrees to share the summary.
 */
export function ResultAdvisor({ context }: { context: ResultContext }) {
  const [open, setOpen] = React.useState(false)
  const [shared, setShared] = React.useState(false)
  const [entryVisible, setEntryVisible] = React.useState(true)
  const [draft, setDraft] = React.useState('')
  const { turns, busy, ask, stop, clear } = useConversation(context)
  const entry = React.useRef<HTMLElement>(null)
  const panel = React.useRef<HTMLElement>(null)
  const input = React.useRef<HTMLTextAreaElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const opener = React.useRef<HTMLElement | null>(null)
  const advice = TIER_ADVICE[context.tier]
  const streaming = turns.some((t) => t.result === null && t.text.length > 0)
  const orb: OrbState = streaming ? 'speaking' : busy ? 'thinking' : 'idle'
  const tooLong = draft.trim().length > MAX_QUESTION

  React.useEffect(() => {
    const element = entry.current
    if (!element) return
    const watcher = new IntersectionObserver(([e]) => setEntryVisible(e.isIntersecting), { threshold: 0.2 })
    watcher.observe(element)
    return () => watcher.disconnect()
  }, [])

  function show(question?: string) {
    opener.current = document.activeElement as HTMLElement | null
    setOpen(true)
    if (question) {
      setShared(true)
      ask(question, 'en')
    }
  }

  function hide() {
    setOpen(false)
    opener.current?.focus?.()
  }

  React.useEffect(() => {
    if (!open) return
    const first = shared ? input.current : panel.current?.querySelector<HTMLElement>('[data-first]')
    first?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, shared])

  const lastTurn = turns[turns.length - 1]
  const progress = lastTurn ? `${lastTurn.text.length}${lastTurn.result?.outcome ?? ''}` : ''
  React.useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [turns.length, progress])

  function send(question: string) {
    const text = question.trim()
    if (text.length < 2 || text.length > MAX_QUESTION || busy) return
    ask(text, 'en')
    setDraft('')
  }

  const style = { '--tone': TONE[context.tier] } as React.CSSProperties

  return (
    <>
      <section ref={entry} aria-labelledby="advisor-title" style={style} className="ai-advisor-entry">
        <AssistantOrb variant="compact" state="idle" className="ai-advisor-orb" />
        <div className="min-w-0 space-y-3">
          <div>
            <h3 id="advisor-title" className="text-xl font-bold leading-tight tracking-tight sm:text-2xl">Not sure what {context.scorePercent.toFixed(1)}% means?</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Ask the assistant. It can see your result and the factors behind it, and answers from health guidelines.</p>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Suggested questions">
            {SUGGESTIONS[context.tier].slice(0, 3).map((q) => (
              <li key={q}>
                <button type="button" onClick={() => show(q)} className="ai-advisor-chip">
                  {q}
                  <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => show()} className="text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            Ask your own question
          </button>
        </div>
      </section>

      {!open && !entryVisible && (
        <button type="button" onClick={() => show()} style={style} className="ai-advisor-fab">
          <MessageCircleQuestion className="size-5" aria-hidden="true" />
          <span>Ask about your result</span>
        </button>
      )}

      {open && (
        <aside ref={panel} role="dialog" aria-label="Ask about your result" style={style} className="ai-advisor-panel">
          <header className="ai-advisor-head">
            <AssistantOrb variant="compact" state={orb} size="46px" className="ai-advisor-orb-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Your result, explained</p>
              <p className="truncate text-xs text-muted-foreground">{advice.name} · {context.scorePercent.toFixed(1)}%</p>
            </div>
            {turns.length > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={clear} className="h-8 rounded-full px-3 text-xs">Clear</Button>
            )}
            <button type="button" onClick={hide} aria-label="Close" className="ai-advisor-close"><X className="size-4" aria-hidden="true" /></button>
          </header>

          {!shared ? (
            <div className="ai-advisor-body space-y-4">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-sm leading-6">
                  To answer, I will send this summary of your result to an outside AI service. It has no name, date of birth or place, and Lungent does not save it. The service may keep what it receives.
                </p>
              </div>
              <details className="rounded-2xl border border-border/70 bg-background/50 px-3.5 py-2.5 text-sm">
                <summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">See exactly what is shared</summary>
                <pre className="mt-2 whitespace-pre-wrap text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">{describeResult(context)}</pre>
              </details>
              <Button data-first type="button" onClick={() => setShared(true)} className="h-11 w-full cursor-pointer rounded-full">Share and ask</Button>
            </div>
          ) : (
            <>
              <div ref={scroller} className="ai-advisor-body overscroll-contain">
                {turns.length === 0 ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Start with a question</p>
                    {SUGGESTIONS[context.tier].map((q) => (
                      <button key={q} type="button" onClick={() => send(q)} className="ai-advisor-row">
                        <span>{q}</span>
                        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <ol aria-label="Conversation" aria-busy={busy} className="space-y-6">
                    {turns.map((turn) => (
                      <TurnView key={turn.id} turn={turn} onRetry={() => !busy && ask(turn.question, turn.lang)} />
                    ))}
                  </ol>
                )}
              </div>
              <div className="ai-advisor-foot">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    send(draft)
                  }}
                  className="flex items-end gap-2 rounded-[22px] border border-input bg-background/80 p-1.5 pl-4 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-ring/20"
                >
                  <label htmlFor="advisor-question" className="sr-only">Your question about this result</label>
                  <textarea
                    id="advisor-question"
                    ref={input}
                    rows={1}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        send(draft)
                      }
                    }}
                    placeholder="Ask about your result"
                    aria-invalid={tooLong}
                    className="field-sizing-content max-h-32 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-base !outline-none placeholder:text-muted-foreground"
                  />
                  {busy ? (
                    <Button type="button" variant="outline" onClick={stop} className="h-10 shrink-0 cursor-pointer rounded-full px-3.5">
                      <Square className="size-3.5 fill-current" aria-hidden="true" />Stop
                    </Button>
                  ) : (
                    <Button type="submit" disabled={draft.trim().length < 2 || tooLong} aria-label="Send" className="h-10 shrink-0 cursor-pointer rounded-full px-3.5">
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </form>
                {tooLong && <p role="alert" className="mt-1.5 px-1 text-sm font-medium text-destructive">Please keep the question under 500 characters.</p>}
                <p className="mt-2 px-1 text-[11px] leading-4 text-muted-foreground">This explains your screening estimate. It is not a diagnosis or medical advice, and it can be wrong. In an emergency call 999.</p>
              </div>
            </>
          )}
        </aside>
      )}
    </>
  )
}
