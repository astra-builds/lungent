// The animation loop behind every page: chooses the staging, eases toward it and
// draws. Pages with [data-chapter] sections are choreographed by scroll.
import { breath, updateBreath } from './breath'
import { createStage, type Stage } from './gl/stage'
import { mixViews, sceneForPath, sceneView, type Live, type SceneKey, type View } from './scenes'
import { emitFrame, signal } from './store'

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const visible = (el: Element) => el.getClientRects().length > 0

export function startEngine(canvas: HTMLCanvasElement, currentPath: () => string) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // The loop keeps running without 3D: the page's own storytelling depends on it.
  let stage: Stage | null = null
  const withoutStage = () => {
    stage?.dispose()
    stage = null
    canvas.hidden = true
    document.documentElement.classList.add('no-webgl')
  }
  try {
    stage = createStage(canvas, { reduced })
  } catch (error) {
    console.warn('[Lungent] 3D background unavailable', error)
    withoutStage()
  }
  let struggling = 0

  const live: Live = { breath: 0.2, pulse: -1, grow: reduced ? 1 : 0, voice: 0, dust: 0.55, smog: 0.6 }
  let view: View | null = null
  let last = performance.now()
  let elapsed = 0
  let frame = 0
  let handle = 0

  function staging(path: string) {
    const options = { narrow: window.innerWidth < 1180, dark: document.documentElement.classList.contains('dark') }
    const sections = [...document.querySelectorAll<HTMLElement>('[data-chapter]')].filter(visible)
    const vh = window.innerHeight

    if (!sections.length) {
      let key: SceneKey = sceneForPath(path)
      const tier = key === 'assess' ? signal.tier : null
      const target = sceneView(key, { ...options, tier })
      if (key === 'assess') {
        target.soot = signal.soot
        if (signal.thinking) {
          target.scene = 1
          target.scale *= 0.86
        }
      }
      if (key === 'how') {
        // The further you read, the deeper into the airway you go.
        const p = clamp(window.scrollY / Math.max(1, document.documentElement.scrollHeight - vh))
        target.scale *= 1 + p * 1.1
        target.turn += p * 1.6
        target.gen = 3 + p * 20
      }
      return { target, chapter: key, covered: false }
    }

    const keys = sections.map((el) => el.dataset.chapter as SceneKey)
    const rects = sections.map((el) => el.getBoundingClientRect())
    let target = sceneView(keys[0], options)
    let chapter = keys[0]
    for (let i = 1; i < sections.length; i++) {
      const t = clamp((vh * 0.88 - rects[i].top) / (vh * 0.76))
      if (t <= 0) break
      target = mixViews(target, sceneView(keys[i], options), smooth(t))
      if (t > 0.5) chapter = keys[i]
    }
    const dive = keys.indexOf('descent')
    if (chapter === 'descent' && dive >= 0) {
      const p = clamp(-rects[dive].top / Math.max(1, rects[dive].height - vh))
      target.scale *= 1 + p * 0.55
      target.turn += p * 1.25
      target.y -= p * 0.12
      target.gen = 1 + p * 8
    }
    const finale = keys.indexOf('finale')
    if (finale >= 0 && rects[finale].bottom < vh) target.y += (2 * (vh - rects[finale].bottom)) / vh
    const covered = [...document.querySelectorAll('[data-cover]')].some((el) => {
      if (!visible(el)) return false
      const r = el.getBoundingClientRect()
      return r.top <= 0 && r.bottom >= vh
    })
    return { target, chapter, covered }
  }

  function tick(now: number) {
    handle = requestAnimationFrame(tick)
    // If the machine still cannot keep up, the background steps aside for good.
    if (stage && !document.hidden && frame > 20) {
      struggling = now - last > 70 ? struggling + 1 : Math.max(0, struggling - 1)
      if (struggling > 24) withoutStage()
    }
    // A frame timestamp can predate the start-up clock reading: time must never run backwards.
    const dt = Math.min(Math.max(0, now - last) / 1000, 0.05)
    last = Math.max(last, now)
    elapsed += dt
    frame++

    updateBreath(dt, reduced)
    const { target, chapter, covered } = staging(currentPath())
    // Page changes glide; scrolling stays closely attached to the finger.
    view = view ? mixViews(view, target, reduced ? 1 : 1 - Math.exp(-dt * 5.5)) : target
    view.ink = target.ink
    if (!reduced) live.grow = Math.min(1, live.grow + dt / 3.2)
    live.breath = signal.thinking ? 0.5 + Math.sin(elapsed * 4) * 0.4 : breath.value
    live.pulse = signal.thinking && !reduced ? (elapsed * 0.9) % 1.3 : breath.pulse
    live.voice = signal.thinking && !reduced ? 0.45 + Math.sin(elapsed * 7.3) * 0.25 + Math.sin(elapsed * 11) * 0.15 : 0

    document.documentElement.dataset.stage = chapter
    emitFrame({ gen: live.grow < 1 ? live.grow * 23 : view.gen, chapter, breath: breath.value, growth: live.grow })

    // Working screens get a calmer, half-rate background so tables stay responsive.
    const calm = chapter === 'workspace'
    if (!stage || covered || (calm && frame % 3)) return
    stage.render(view, live, elapsed, calm ? dt * 3 : dt)
  }
  handle = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(handle)
    stage?.dispose()
    delete document.documentElement.dataset.stage
  }
}
