import * as React from 'react'
import { cn } from '@/lib/utils'
import { COPY } from '../messages'
import type { Lang } from '../types'

export type OrbState = 'idle' | 'thinking' | 'speaking'
type OrbVariant = 'hero' | 'compact' | 'avatar'

type Dot = { x: number; y: number; dot: string; dur: string; delay: string }

// Fixed positions keep server and client markup identical. Particles sit on the
// face of the sphere, with the brighter, larger ones toward the viewer.
const DOTS: Dot[] = Array.from({ length: 16 }, (_, i) => {
  const angle = i * 2.399963
  const radius = 19 + ((i * 53) % 28)
  const depth = (Math.sin(angle) + 1) / 2
  return {
    x: Number((Math.cos(angle) * radius).toFixed(2)),
    y: Number((Math.sin(angle) * radius * 0.88).toFixed(2)),
    dot: `${(2 + depth * 2.2).toFixed(1)}px`,
    dur: `${(4.4 + (i % 5) * 0.85).toFixed(1)}s`,
    delay: `${(-(i % 7) * 0.55).toFixed(2)}s`,
  }
})

export function AssistantOrb({
  state = 'idle',
  lang = 'en',
  variant = 'hero',
  status,
  size,
  className,
}: {
  state?: OrbState
  lang?: Lang
  variant?: OrbVariant
  status?: string
  /** Any CSS length, e.g. clamp(250px, 24vw, 350px). */
  size?: string
  className?: string
}) {
  const copy = COPY[lang]
  const label =
    status ?? (state === 'thinking' ? copy.steps.searching : state === 'speaking' ? copy.steps.writing : copy.orbIdle)
  const avatar = variant === 'avatar'

  return (
    <div
      className={cn(
        'ai-orb',
        `ai-orb-${state}`,
        variant === 'compact' && 'ai-orb-compact',
        avatar && 'ai-orb-avatar',
        className
      )}
      style={size ? ({ '--orb-size': size } as React.CSSProperties) : undefined}
      role={avatar ? undefined : 'img'}
      aria-label={avatar ? undefined : `${copy.assistantName}. ${label}.`}
      aria-hidden={avatar ? true : undefined}
    >
      <span className="ai-orb-halo" aria-hidden="true" />
      <span className="ai-orb-ring-a" aria-hidden="true" />
      <span className="ai-orb-ring-b" aria-hidden="true" />
      <span className="ai-orb-ripple" aria-hidden="true" />
      <span className="ai-orb-ripple-b" aria-hidden="true" />
      <span className="ai-orb-core" aria-hidden="true" />
      <span className="ai-orb-sheen" aria-hidden="true" />
      <span className="ai-orb-dots" aria-hidden="true">
        {DOTS.map((dot, index) => (
          <span
            key={index}
            className="ai-orb-dot"
            style={
              {
                '--x': dot.x,
                '--y': dot.y,
                '--dot': dot.dot,
                '--dur': dot.dur,
                '--delay': dot.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </span>
    </div>
  )
}
