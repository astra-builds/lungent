import Link from 'next/link'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Turn } from '../conversation'
import { COPY } from '../messages'
import { citedNumbers } from '../prompt'
import { AnswerText } from './answer-text'
import { AssistantOrb } from './assistant-orb'
import { SourceList } from './source-list'
import { UrgentNotice } from './urgent-notice'

function Outcome({ turn, onRetry }: { turn: Turn; onRetry: () => void }) {
  const copy = COPY[turn.lang]
  const result = turn.result
  if (!result || result.outcome === 'answered' || result.outcome === 'urgent' || result.outcome === 'stopped') return null
  const message =
    result.outcome === 'off_topic' ? copy.offTopic
    : result.outcome === 'not_covered' ? copy.notCovered
    : result.outcome === 'boundary' ? copy.boundary[result.boundary]
    : result.outcome === 'network' ? copy.network
    : result.outcome === 'signed_out' ? copy.signIn
    : copy.unavailable[result.reason]
  const retry = result.outcome === 'network' || (result.outcome === 'unavailable' && result.reason !== 'unconfigured')
  return (
    <div className="space-y-3">
      <p className="leading-7 text-foreground">{message}</p>
      {turn.sources.length > 0 && <p className="text-sm text-muted-foreground">{copy.passagesInstead}</p>}
      {result.outcome === 'signed_out' && (
        <Link href="/login?redirect=/assistant" className="font-semibold text-primary underline underline-offset-4">{copy.signInLink}</Link>
      )}
      {retry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {copy.tryAgain}
        </Button>
      )}
    </div>
  )
}

export function TurnView({ turn, onRetry }: { turn: Turn; onRetry: () => void }) {
  const copy = COPY[turn.lang]
  // Once the answer is complete, list only what it actually cites.
  const cited = turn.result?.outcome === 'answered' ? new Set(citedNumbers(turn.text)) : null
  const sources = cited ? turn.sources.filter((source) => cited.has(source.n)) : turn.sources
  const streaming = turn.result === null && turn.text.length > 0
  const state = turn.result === null ? (streaming ? 'speaking' : 'thinking') : 'idle'

  return (
    <li className="ai-message scroll-mt-24 space-y-3" lang={turn.lang}>
      <div className="flex justify-end">
        <p className="max-w-[88%] rounded-[22px] rounded-br-md bg-primary px-4 py-2.5 text-sm leading-6 text-primary-foreground shadow-sm [overflow-wrap:anywhere] sm:max-w-[80%]">
          <span className="sr-only">{copy.yourQuestion}: </span>
          {turn.question}
        </p>
      </div>

      <div className="flex items-start gap-2.5 sm:gap-3">
        <AssistantOrb variant="avatar" state={state} lang={turn.lang} className="mt-1" />
        <div className="min-w-0 flex-1 space-y-3 rounded-[22px] rounded-tl-md border border-border/70 bg-background/55 px-4 py-3.5 sm:px-5 sm:py-4">
          <p className="sr-only">{copy.assistantName}</p>
          {turn.urgent && <UrgentNotice flags={turn.urgent} lang={turn.lang} followed={Boolean(turn.text)} />}

          {turn.result === null && (
            <p role="status" className="flex items-center gap-2 text-sm font-medium text-primary">
              <span className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="ai-step-dot size-1.5 rounded-full bg-primary"
                    style={{ animationDelay: `${dot * 0.18}s` }}
                  />
                ))}
              </span>
              {turn.step ? copy.steps[turn.step] : copy.steps.searching}
            </p>
          )}

          {turn.text && <AnswerText text={turn.text} sources={turn.sources} lang={turn.lang} />}
          <Outcome turn={turn} onRetry={onRetry} />
          <SourceList sources={sources} lang={turn.lang} />
        </div>
      </div>
    </li>
  )
}
