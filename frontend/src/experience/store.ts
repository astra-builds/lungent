// A tiny channel between pages and the background lungs. Pages describe what is
// happening; the lungs react. Nothing here changes how any feature behaves.
import type { Tier } from './scenes'

export interface AmbientSignal {
  soot: number
  thinking: boolean
  tier: Tier | null
}

const initial: AmbientSignal = { soot: 0, thinking: false, tier: null }
export const signal: AmbientSignal = { ...initial }

export function setAmbient(patch: Partial<AmbientSignal>) {
  Object.assign(signal, patch)
}

export function resetAmbient() {
  Object.assign(signal, initial)
}

export interface Frame {
  gen: number
  chapter: string
  breath: number
  growth: number
}

type Listener = (frame: Frame) => void
const listeners = new Set<Listener>()

export function onFrame(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function emitFrame(frame: Frame) {
  listeners.forEach((listener) => listener(frame))
}
