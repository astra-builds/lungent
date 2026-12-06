'use client'

import * as React from 'react'
import { ArrowUp, ArrowUpRight, ShieldCheck, Sparkles, Square, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { answerLanguage } from '../language'
import { COPY } from '../messages'
import { MAX_QUESTION, type Lang } from '../types'
import { AssistantOrb, type OrbState } from './assistant-orb'
import { TurnView } from './turn-view'
import { useConversation } from './use-conversation'

const LANGUAGES: { code: Lang; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'bn', name: 'বাংলা' },
]

export function AssistantChat() {
  const [lang, setLang] = React.useState<Lang>('en')
  const [draft, setDraft] = React.useState('')
  const [announcement, setAnnouncement] = React.useState('')
  const { turns, busy, ask, stop, clear } = useConversation()
  const copy = COPY[lang]
  const input = React.useRef<HTMLTextAreaElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const stickToBottom = React.useRef(true)
  const previousCount = React.useRef(0)
  const announced = React.useRef({ id: -1, length: 0 })
  const last = turns[turns.length - 1]
  const streaming = turns.some((turn) => turn.result === null && turn.text.length > 0)
  const orbState: OrbState = streaming ? 'speaking' : busy ? 'thinking' : 'idle'
  const busyTurn = turns.find((turn) => turn.result === null)
  const orbStatus = busyTurn?.step ? COPY[busyTurn.lang].steps[busyTurn.step] : copy.orbIdle
  const tooLong = draft.trim().length > MAX_QUESTION

  // Follow the stream, but stop following as soon as the reader scrolls up.
  React.useEffect(() => {
    const element = scroller.current
    if (!element || !turns.length) return
    const freshQuestion = turns.length !== previousCount.current
    previousCount.current = turns.length
    if (!stickToBottom.current) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollTo({ top: element.scrollHeight, behavior: freshQuestion && !calm ? 'smooth' : 'auto' })
  }, [turns.length, last?.id, last?.text.length, last?.step, last?.result])

  // Announce complete sentences as they arrive instead of re-reading every token.
  React.useEffect(() => {
    if (!last) {
      setAnnouncement('')
      announced.current = { id: -1, length: 0 }
      return
    }
    if (last.result !== null) {
      setAnnouncement(COPY[last.lang].ready)
      return
    }
    if (announced.current.id !== last.id) announced.current = { id: last.id, length: 0 }
    const boundary = Math.max(
      last.text.lastIndexOf('. '),
      last.text.lastIndexOf('! '),
      last.text.lastIndexOf('? '),
      last.text.lastIndexOf('।'),
      last.text.lastIndexOf('\n')
    )
    if (boundary + 1 > announced.current.length) {
      const fresh = last.text.slice(announced.current.length, boundary + 1).trim()
      announced.current.length = boundary + 1
      if (fresh) setAnnouncement(fresh)
    }
  }, [last])

  function send(question: string) {
    const text = question.trim()
    if (text.length < 2 || text.length > MAX_QUESTION || busy) return
    stickToBottom.current = true
    ask(text, lang)
    setDraft('')
    input.current?.focus()
  }

  function clearConversation() {
    clear()
    setDraft('')
    stickToBottom.current = true
    previousCount.current = 0
    announced.current = { id: -1, length: 0 }
    setAnnouncement('')
    input.current?.focus()
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex items-start gap-3.5 min-[1180px]:hidden">
        <AssistantOrb
          variant="compact"
          state={orbState}
          status={orbStatus}
          lang={lang}
          className="mt-0.5"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-primary">{copy.assistantName}</p>
          <h1 className="mt-1 text-[1.5rem] font-bold leading-[1.12] tracking-tight sm:text-3xl">{copy.title}</h1>
          <p className="mt-1.5 hidden text-sm leading-6 text-muted-foreground sm:block">{copy.lead}</p>
        </div>
      </div>

      <div className="grid gap-5 min-[1180px]:grid-cols-[minmax(0,760px)_minmax(0,1fr)] min-[1180px]:gap-7">
        <section
          aria-label={copy.assistantName}
          className="flex h-[calc(100svh-13rem)] min-h-[520px] flex-col overflow-hidden rounded-[30px] border border-border/70 bg-popover/95 shadow-[0_28px_70px_-42px_rgb(20_30_80/0.75)] backdrop-blur-xl min-[1180px]:h-[clamp(560px,calc(100svh-8.5rem),820px)] min-[1180px]:min-h-0"
        >
          <header className="shrink-0 space-y-3.5 border-b border-border/70 px-4 py-4 sm:px-5 min-[1180px]:px-6 min-[1180px]:py-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="hidden min-w-0 items-center gap-2.5 min-[1180px]:flex">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{copy.assistantName}</p>
                  <p className="truncate text-xs text-muted-foreground">{copy.assistantRole}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <div
                  role="group"
                  aria-label={copy.languageLabel}
                  className="inline-flex rounded-full border border-input bg-background/70 p-0.5"
                >
                  {LANGUAGES.map((language) => (
                    <button
                      key={language.code}
                      type="button"
                      lang={language.code}
                      aria-pressed={lang === language.code}
                      onClick={() => setLang(language.code)}
                      className={cn(
                        'min-h-8 cursor-pointer rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                        lang === language.code
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {language.name}
                    </button>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearConversation}
                  disabled={turns.length === 0}
                  aria-label={copy.clear}
                  title={copy.clear}
                  className="h-8 cursor-pointer rounded-full px-2.5 text-xs"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{copy.clear}</span>
                </Button>
              </div>
            </div>

            <div className="hidden min-[1180px]:block">
              <h1 className="text-[1.7rem] font-bold leading-[1.08] tracking-tight">{copy.title}</h1>
              <p className="mt-1.5 max-w-xl text-sm leading-6 text-muted-foreground">{copy.lead}</p>
            </div>
          </header>

          <div
            ref={scroller}
            data-assistant-scroller
            onScroll={() => {
              const element = scroller.current
              if (!element) return
              stickToBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 72
            }}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 [scrollbar-color:rgb(130_137_255/0.38)_transparent] sm:px-5 lg:px-6"
          >
            {turns.length === 0 ? (
              <div className="flex min-h-full flex-col justify-center py-2">
                <div className="mx-auto w-full max-w-xl">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Sparkles className="size-4 text-primary" aria-hidden="true" />
                    {copy.suggestionsTitle}
                  </div>
                  <div role="group" aria-label={copy.samplesLabel} className="mt-3 grid gap-2 sm:grid-cols-2">
                    {copy.samples.map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        lang={answerLanguage(sample, lang)}
                        onClick={() => send(sample)}
                        className="group flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border/80 bg-background/60 px-3.5 py-3 text-left text-sm font-medium leading-5 text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:hover:translate-y-0"
                      >
                        <span>{sample}</span>
                        <ArrowUpRight
                          className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <ol aria-label={copy.conversation} aria-busy={busy} className="space-y-6 sm:space-y-7">
                {turns.map((turn) => (
                  <TurnView key={turn.id} turn={turn} onRetry={() => !busy && ask(turn.question, turn.lang)} />
                ))}
              </ol>
            )}
          </div>

          <div className="shrink-0 border-t border-border/70 bg-popover/95 px-3 pb-3 pt-3 sm:px-4 sm:pb-4">
            <form
              onSubmit={(event) => {
                event.preventDefault()
                send(draft)
              }}
              className="rounded-[24px] border border-input bg-background/80 p-1.5 pl-4 shadow-sm transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-ring/20"
            >
              <div className="flex items-end gap-2">
                <label htmlFor="assistant-question" className="sr-only">{copy.inputLabel}</label>
                <textarea
                  id="assistant-question"
                  ref={input}
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    // Bangla keyboards use Enter to accept a composition.
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault()
                      send(draft)
                    }
                  }}
                  placeholder={copy.placeholder}
                  aria-invalid={tooLong}
                  aria-describedby="assistant-notes"
                  className="field-sizing-content max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base text-foreground !outline-none placeholder:text-muted-foreground"
                />
                {busy ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={stop}
                    className="h-11 shrink-0 cursor-pointer rounded-full px-3.5 sm:px-4"
                  >
                    <Square className="size-3.5 fill-current" aria-hidden="true" />
                    {copy.stop}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={draft.trim().length < 2 || tooLong}
                    aria-label={copy.send}
                    className="h-11 shrink-0 cursor-pointer rounded-full px-3.5 sm:px-4"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{copy.send}</span>
                  </Button>
                )}
              </div>
            </form>
            {tooLong && <p role="alert" className="mt-1.5 px-1 text-sm font-medium text-destructive">{copy.tooLong}</p>}

            <div id="assistant-notes" className="mt-2 px-1">
              <p className="text-[11px] leading-4 text-muted-foreground">{copy.disclaimer}</p>
              <details className="mt-1 text-[11px] leading-4 text-muted-foreground">
                <summary className="cursor-pointer font-medium text-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {copy.notesSummary}
                </summary>
                <div className="mt-2 space-y-1.5">
                  <p>{copy.privacy}</p>
                  <p lang="en">
                    Sources include MedlinePlus, the National Cancer Institute, the US Preventive Services Task Force, CC BY and CC0 reviews from Europe PMC, and the NHS.
                    Contains public sector information licensed under the{' '}
                    <a
                      href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2"
                    >
                      Open Government Licence v3.0
                    </a>
                    . None of these organisations endorses this service.
                  </p>
                </div>
              </details>
            </div>
          </div>
        </section>

        <aside
          aria-label={copy.assistantName}
          className="relative hidden flex-col items-center justify-center gap-7 rounded-[30px] px-2 min-[1180px]:flex"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 top-1/2 -z-10 h-[430px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.2),rgba(129,140,248,0.08)_55%,transparent_74%)] blur-2xl"
          />
          <AssistantOrb variant="hero" state={orbState} status={orbStatus} lang={lang} size="clamp(250px,24vw,350px)" />
          <div className="max-w-[300px] text-center">
            <p className="text-sm font-semibold text-foreground">{orbStatus}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{copy.orbCaption}</p>
          </div>
          <div className="inline-flex max-w-[320px] items-center gap-2 rounded-full border border-border/70 bg-popover/70 px-3.5 py-2 text-center text-[11px] font-medium leading-4 text-muted-foreground backdrop-blur-md">
            <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{copy.assistantRole}</span>
          </div>
        </aside>
      </div>

      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</p>
    </div>
  )
}
