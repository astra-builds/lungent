'use client'

// The moving pieces of the home page journey.
import * as React from 'react'
import { useRouter } from 'next/navigation'
import Lenis from 'lenis'
import { breath, holdBreath, setBreathSound } from './breath'
import { onFrame } from './store'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** Smooth scrolling for the journey only; working screens keep native scrolling. */
export function useSmoothScroll() {
  React.useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.095 })
    return () => lenis.destroy()
  }, [])
}

/** A headline whose letters rise in, then keep breathing with the lungs. */
export function BreathingTitle({ lines }: { lines: string[] }) {
  const ref = React.useRef<HTMLHeadingElement>(null)

  React.useEffect(() => {
    const history: number[] = []
    const narrow = window.matchMedia('(max-width: 900px)')
    let frame = 0
    return onFrame(({ breath: value }) => {
      history.unshift(value)
      history.length = Math.min(history.length, 40)
      if (++frame % 2 || window.scrollY > window.innerHeight) return
      ref.current?.querySelectorAll<HTMLElement>('.xp-line').forEach((line, i) => {
        const b = history[Math.min(history.length - 1, i * 13)]
        const [width, optical] = narrow.matches ? [84 + b * 8, 28] : [81 + b * 13, 96]
        line.style.fontVariationSettings = `"wght" ${Math.round(460 + b * 215)}, "wdth" ${width.toFixed(1)}, "opsz" ${optical}`
      })
    })
  }, [])

  const offsets = lines.map((_, i) => lines.slice(0, i).join('').length)
  return (
    <h1 ref={ref} className="xp-title" aria-label={lines.join(' ')}>
      {lines.map((line, row) => (
        <React.Fragment key={line}>
          <span className="xp-line" aria-hidden="true">
            {line.split(' ').map((word, w, words) => (
              <React.Fragment key={`${word}-${w}`}>
                <span className="xp-word">
                  {[...word].map((char, c) => (
                    <span key={c} className="xp-char" style={{ '--i': offsets[row] + words.slice(0, w).join('').length + c } as React.CSSProperties}>
                      {char}
                    </span>
                  ))}
                </span>
                {w < words.length - 1 ? ' ' : null}
              </React.Fragment>
            ))}
          </span>{' '}
        </React.Fragment>
      ))}
    </h1>
  )
}

function useHold(onStart: () => void, onEnd: () => void) {
  const down = React.useRef(false)
  const start = () => {
    if (down.current) return
    down.current = true
    onStart()
  }
  const end = () => {
    if (!down.current) return
    down.current = false
    onEnd()
  }
  return {
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      start()
    },
    onPointerUp: end,
    onPointerCancel: end,
    onBlur: end,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return
      e.preventDefault()
      if (!e.repeat) start()
    },
    onKeyUp: (e: React.KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') end()
    },
  }
}

export function BreathControls() {
  const [label, setLabel] = React.useState('Press and hold to breathe in')
  const [holding, setHolding] = React.useState(false)
  const [sound, setSound] = React.useState(false)
  const hold = useHold(
    () => {
      holdBreath(true)
      setHolding(true)
      setLabel('Keep breathing in')
    },
    () => {
      const seconds = breath.heldFor
      holdBreath(false)
      setHolding(false)
      setLabel(seconds > 0.8 ? `Breathe out. That was ${seconds.toFixed(1)} seconds` : 'Press and hold to breathe in')
    }
  )

  // Leaving the page silences the breath.
  React.useEffect(
    () => () => {
      setBreathSound(false)
      holdBreath(false)
    },
    []
  )

  return (
    <div className="xp-controls">
      <button type="button" className="xp-hold" data-holding={holding} {...hold}>
        <span className="xp-hold-dot" aria-hidden="true" />
        <span>{label}</span>
      </button>
      <button
        type="button"
        className="xp-sound"
        aria-pressed={sound}
        onClick={() => {
          setBreathSound(!sound)
          setSound(!sound)
        }}
      >
        <span className="xp-bars" aria-hidden="true"><i /><i /><i /><i /></span>
        <span className="xp-sound-text">{sound ? 'Sound on' : 'Sound off'}</span>
      </button>
    </div>
  )
}

const NAMES: [number, string][] = [
  [0, 'Windpipe'], [1, 'Main bronchi'], [2, 'Lobar bronchi'], [3, 'Segmental bronchi'], [5, 'Small airways'],
  [8, 'Bronchioles'], [16, 'Terminal bronchioles'], [17, 'Breathing bronchioles'], [20, 'Alveolar ducts'], [23, 'Air sacs'],
]

/** How far down the airway the page has travelled: generation 0 to 23. */
export function AirwayGauge() {
  const [gen, setGen] = React.useState(0)
  React.useEffect(() => onFrame((frame) => setGen(Math.round(frame.gen))), [])
  return (
    <aside className="xp-gauge" aria-hidden="true">
      <div className="xp-ticks">
        {Array.from({ length: 24 }, (_, i) => (
          <i key={i} data-on={i <= gen} />
        ))}
      </div>
      <p>
        <b>{gen}</b>
        <span>{NAMES.filter(([from]) => gen >= from).pop()?.[1]}</span>
      </p>
    </aside>
  )
}

const DIVE = [
  'Every breath forks about 23 times on its way into you.',
  'It ends in roughly 480 million tiny air sacs.',
  'Trouble can grow in there for a long time without a sound.',
]

/** Three lines that surface and pass by while the camera travels into the bronchi. */
export function DiveStory() {
  const ref = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return onFrame(() => {
      const section = ref.current
      if (!section) return
      const r = section.getBoundingClientRect()
      const vh = window.innerHeight
      if (r.bottom < 0 || r.top > vh) return
      const progress = clamp((vh * 0.5 - r.top) / Math.max(1, r.height - vh * 0.5))
      section.querySelectorAll<HTMLElement>('.xp-dive-line').forEach((line, i, all) => {
        let offset = progress - (i + 0.5) / all.length
        if (i === all.length - 1) offset = Math.min(0, offset)
        const away = Math.abs(offset) * all.length
        const opacity = clamp((0.62 - away) * 4)
        line.style.opacity = String(opacity)
        line.style.transform = `scale(${1 + offset * 1.5})`
        line.style.filter = opacity < 1 ? `blur(${((1 - opacity) * 16).toFixed(1)}px)` : 'none'
      })
    })
  }, [])

  return (
    <section ref={ref} className="xp-descent" data-chapter="descent">
      <div className="xp-dive-stage">
        {DIVE.map((text) => (
          <p key={text} className="xp-dive-line">{text}</p>
        ))}
      </div>
    </section>
  )
}

const NEEDED = 3.2

/** Hold for one full breath to begin the assessment. A plain link sits beside it. */
export function BreathHold({ href }: { href: string }) {
  const router = useRouter()
  const ring = React.useRef<SVGCircleElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const state = React.useRef({ pressing: false, progress: 0, done: false })
  const [label, setLabel] = React.useState('Hold to begin')

  React.useEffect(() => {
    Object.assign(state.current, { pressing: false, progress: 0, done: false })
    setLabel('Hold to begin')
    router.prefetch(href)
    let last = performance.now()
    const stop = onFrame(() => {
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const s = state.current
      if (s.done) return
      s.progress = s.pressing ? Math.min(1, s.progress + dt / NEEDED) : Math.max(0, s.progress - dt * 0.8)
      if (ring.current) ring.current.style.strokeDashoffset = String(1 - s.progress)
      button.current?.style.setProperty('--p', s.progress.toFixed(3))
      if (s.progress >= 1) {
        s.done = true
        holdBreath(false)
        setLabel('Now let it out')
        router.push(href)
      }
    })
    return stop
  }, [href, router])

  const hold = useHold(
    () => {
      state.current.pressing = true
      holdBreath(true)
      setLabel('Breathe in')
    },
    () => {
      state.current.pressing = false
      holdBreath(false)
      if (!state.current.done) setLabel(state.current.progress > 0.25 ? 'Hold a little longer' : 'Hold to begin')
    }
  )

  return (
    <button
      ref={button}
      type="button"
      className="xp-big-hold"
      {...hold}
      onClick={(e) => {
        // Assistive technology may send a bare click with no press-and-hold.
        if (e.detail === 0 && !state.current.done) router.push(href)
      }}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="56" />
        <circle ref={ring} className="xp-ring" cx="60" cy="60" r="56" pathLength="1" />
      </svg>
      <span>{label}</span>
    </button>
  )
}
