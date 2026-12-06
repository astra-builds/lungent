// How the living lungs are staged on every page, in both themes.
// scene: 0 lungs, 1 voice orb, 2 open air, 3 air sacs, 4 lungs again.

export interface View {
  scene: number
  x: number
  y: number
  scale: number
  turn: number
  fade: number
  line: number
  soot: number
  gen: number
  ink: number
  glowX: number
  glowY: number
  top: number[]
  bottom: number[]
  glow: number[]
  deep: number[]
  tissue: number[]
  spark: number[]
}

export interface Live {
  breath: number
  pulse: number
  grow: number
  voice: number
  dust: number
  smog: number
}

export type SceneKey =
  | 'hero' | 'descent' | 'check' | 'stats' | 'evidence' | 'care' | 'finale'
  | 'assess' | 'auth' | 'notice' | 'how' | 'about' | 'faq' | 'contact' | 'reading' | 'portal' | 'workspace' | 'ask'

export type Tier = 'RULE-OUT' | 'REVIEW' | 'REFER'

type Colours = { top: string; bottom: string; glow: string; deep: string; tissue: string; spark: string }
type Place = { scene: number; x: number; y: number; scale: number; turn: number; fade: number; line: number; gen: number; glowX: number; glowY: number }

const place: Place = { scene: 0, x: 0, y: 0, scale: 1, turn: 0, fade: 1, line: 1, gen: 0, glowX: 0.74, glowY: 0.56 }

const PLACES: Record<SceneKey, Partial<Place>> = {
  hero: { x: 0.5, y: -0.09, scale: 0.93, turn: -0.12 },
  descent: { x: 0.08, y: -0.42, scale: 3.05, turn: 0.45, fade: 0.82, gen: 4, glowX: 0.5, glowY: 0.5 },
  check: { x: 0.54, y: -0.07, scale: 0.97, turn: 0.1, gen: 10, glowY: 0.5 },
  stats: { scene: 2, gen: 13, fade: 0.8, glowX: 0.3, glowY: 0.45 },
  evidence: { scene: 2, gen: 17 },
  care: { scene: 3, x: 0.02, y: 0.02, scale: 1.3, fade: 0.28, gen: 23, glowX: 0.5, glowY: 0.5 },
  finale: { scene: 4, y: 0.31, scale: 0.54, fade: 0.9, glowX: 0.5, glowY: 0.68 },
  assess: { x: 0.57, y: -0.06, scale: 0.86, turn: 0.08, fade: 0.95, gen: 8, glowX: 0.8 },
  auth: { x: -0.5, y: -0.07, scale: 0.94, turn: 0.15, glowX: 0.26, glowY: 0.52 },
  notice: { y: 0.42, scale: 0.42, fade: 0.65, glowX: 0.5, glowY: 0.75 },
  how: { x: 0.74, y: -0.08, scale: 0.98, turn: -0.3, fade: 0.38, gen: 5 },
  about: { scene: 3, x: 0.72, y: 0.04, scale: 0.9, fade: 0.42, gen: 23, glowX: 0.82 },
  faq: { scene: 1, x: 0.74, y: 0.02, scale: 0.72, fade: 0.42, gen: 13, glowX: 0.82 },
  contact: { scene: 2, fade: 0.55, gen: 18, glowX: 0.3, glowY: 0.4 },
  reading: { scene: 2, fade: 0.28, gen: 15, glowX: 0.5, glowY: 0.9 },
  portal: { scene: 3, x: 0.78, y: 0.22, scale: 0.86, fade: 0.28, gen: 23, glowX: 0.8, glowY: 0.6 },
  workspace: { scene: 3, x: 0.84, y: -0.62, scale: 0.72, fade: 0.2, gen: 23, glowX: 0.95, glowY: 0.05 },
  // The assistant draws its own orb in the layout, so the background only
  // contributes the calm cyan room. Keeping fade at 0 avoids dark dots behind text.
  ask: { scene: 1, x: 0.61, y: 0.02, scale: 0.55, fade: 0, gen: 13, glowX: 0.78, glowY: 0.48 },
}

const NARROW: Partial<Record<SceneKey, Partial<Place>>> = {
  hero: { x: 0, y: 0.43, scale: 0.6 },
  descent: { x: 0, y: -0.3, scale: 2.2 },
  check: { x: 0.2, y: 0.3, scale: 0.72, fade: 0.3 },
  care: { x: 0, y: 0.3, scale: 0.8, fade: 0.24 },
  finale: { y: 0.4, scale: 0.46 },
  assess: { x: 0.25, y: 0.38, scale: 0.55, fade: 0.2 },
  auth: { x: 0, y: 0.5, scale: 0.5, fade: 0.38 },
  how: { x: 0.3, y: 0.3, scale: 0.6, fade: 0.15 },
  about: { x: 0.2, y: 0.4, scale: 0.55, fade: 0.2 },
  faq: { x: 0.3, y: 0.45, scale: 0.42, fade: 0.2 },
  portal: { x: 0.3, y: 0.45, scale: 0.5, fade: 0.18 },
  workspace: { fade: 0.1 },
  ask: { x: 0, y: 0.4, scale: 0.22, fade: 0 },
}

const night: Colours = { top: '#0c1540', bottom: '#04061a', glow: '#34309a', deep: '#4d63ff', tissue: '#ff93b4', spark: '#d8f4ff' }
const NIGHT: Partial<Record<SceneKey, Partial<Colours>>> = {
  descent: { top: '#1a0f46', bottom: '#050418', glow: '#7c2a78' },
  check: { top: '#0b1234', bottom: '#05071a', glow: '#2d2a78' },
  stats: { top: '#2a1a33', bottom: '#0c0a19', glow: '#6b3140', deep: '#3a78ff' },
  evidence: { top: '#101a44', bottom: '#05071a', glow: '#223073' },
  care: { top: '#300c38', bottom: '#0c0417', glow: '#93204b' },
  assess: { top: '#0b1438', bottom: '#05071a', glow: '#2b2f86' },
  about: { top: '#22103a', bottom: '#07051a', glow: '#6c1d58' },
  faq: { top: '#07253f', bottom: '#040b1e', glow: '#0e5278', deep: '#3a78ff', spark: '#bdf1ff' },
  contact: { top: '#1f1832', bottom: '#080a1a', glow: '#4b2d55' },
  reading: { top: '#0b1234', bottom: '#05071a', glow: '#1d2a6a' },
  portal: { top: '#1c0f38', bottom: '#06051a', glow: '#5a1d55' },
  workspace: { top: '#080c26', bottom: '#050718', glow: '#3a1746' },
  ask: { top: '#07253f', bottom: '#040b1e', glow: '#0e5278', deep: '#3a78ff', spark: '#bdf1ff' },
}
// The finale is an arterial red room in either theme.
const ARTERIAL: Colours = { top: '#ea2f45', bottom: '#9c0c34', glow: '#ff8a70', deep: '#ffc2d0', tissue: '#fff0f2', spark: '#ffffff' }

const day: Colours = { top: '#fbfcff', bottom: '#e8eefb', glow: '#cdd6ff', deep: '#2f3fc4', tissue: '#cf3d74', spark: '#0d6f9e' }
const DAY: Partial<Record<SceneKey, Partial<Colours>>> = {
  descent: { glow: '#e6ccf5' },
  stats: { glow: '#ffe0d2' },
  care: { glow: '#ffd3df' },
  about: { glow: '#f3d6ee' },
  faq: { glow: '#c8ecfb', deep: '#1f62c9' },
  portal: { glow: '#f0d8f2' },
  ask: { glow: '#c8ecfb', deep: '#1f62c9' },
}

const TIERS: Record<Tier, { night: Partial<Colours>; day: Partial<Colours> }> = {
  'RULE-OUT': { night: { glow: '#0c5c70', deep: '#1c9fd0', tissue: '#86f2dc', spark: '#e4fffa' }, day: { glow: '#c3f0e8', deep: '#0a6f8f', tissue: '#0f9d7e' } },
  REVIEW: { night: { glow: '#6e3a0e', deep: '#e07712', tissue: '#ffd68f', spark: '#fff4de' }, day: { glow: '#ffe6bd', deep: '#a8520a', tissue: '#d98a0b' } },
  REFER: { night: { glow: '#7c1530', deep: '#ff3d52', tissue: '#ffb3bd', spark: '#ffffff' }, day: { glow: '#ffd0d6', deep: '#b3122f', tissue: '#e8455c' } },
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

export function sceneView(key: SceneKey, { narrow, dark, tier }: { narrow: boolean; dark: boolean; tier?: Tier | null }): View {
  const p = { ...place, ...PLACES[key], ...(narrow ? NARROW[key] : {}) }
  const arterial = key === 'finale'
  const colours: Colours = arterial
    ? ARTERIAL
    : { ...(dark ? { ...night, ...NIGHT[key] } : { ...day, ...DAY[key] }), ...(tier ? TIERS[tier][dark ? 'night' : 'day'] : {}) }
  const ink = dark || arterial ? 0 : 1
  return {
    ...p,
    soot: 0,
    ink,
    fade: ink ? Math.min(1, p.fade * 0.96) : p.fade,
    top: rgb(colours.top), bottom: rgb(colours.bottom), glow: rgb(colours.glow),
    deep: rgb(colours.deep), tissue: rgb(colours.tissue), spark: rgb(colours.spark),
  }
}

export function mixViews(a: View, b: View, t: number): View {
  const out = {} as Record<string, number | number[]>
  for (const key of Object.keys(a) as (keyof View)[]) {
    const from = a[key]
    const to = b[key]
    out[key] = Array.isArray(from) ? from.map((v, i) => v + ((to as number[])[i] - v) * t) : from + ((to as number) - from) * t
  }
  return out as unknown as View
}

export function sceneForPath(path: string): SceneKey {
  if (path === '/') return 'hero'
  if (path.startsWith('/ai-assessment') || path.startsWith('/self-check')) return 'assess'
  if (/^\/(login|register|forgot-password|reset-password|verify-email)/.test(path)) return 'auth'
  if (/^\/(unauthorized|suspended)/.test(path)) return 'notice'
  if (path.startsWith('/how-it-works')) return 'how'
  if (path.startsWith('/about') || path.startsWith('/profile')) return 'about'
  if (path.startsWith('/faqs')) return 'faq'
  if (path.startsWith('/assistant')) return 'ask'
  if (path.startsWith('/contact')) return 'contact'
  if (/^\/(library|docs|privacy|terms|design-system)/.test(path)) return 'reading'
  if (path.startsWith('/portal')) return 'portal'
  if (/^\/(patient|clinical|healthcare-worker|admin)(\/|$)/.test(path)) return 'workspace'
  return 'reading'
}
