// Procedural lung anatomy: two lung volumes, plus an airway tree grown into
// them by space colonisation (branches grow toward unclaimed air space).

export type Vec3 = [number, number, number] | number[]
export type Rng = () => number
export interface AirwayNode {
  pos: number[]
  parent: AirwayNode | null
  children: AirwayNode[]
  len: number
  load: number
  gen: number
  radius: number
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const APEX = 1.12
export const CARINA: number[] = [0, 0.52, 0]
const gauss = (v: number, mean: number, width: number) => Math.exp(-((v - mean) ** 2) / (width * width))

// The diaphragm pushes the base of each lung into a dome.
const baseY = (ax: number) => -1.1 + 0.32 * Math.exp(-((ax - 0.26) ** 2) / 0.2)

// Cross-section of one lung at height h (0 = base, 1 = apex).
// side -1 is the patient's right lung, +1 the left (which makes room for the heart).
function section(side: number, h: number) {
  const outer = 0.38 + 0.84 * Math.pow(Math.max(0, 1 - h ** 2.2), 0.6)
  let inner = 0.38 - 0.28 * Math.pow(Math.max(0, 1 - h ** 3), 0.5)
  inner += 0.07 * gauss(h, 0.55, 0.2)
  inner += side > 0 ? 0.33 * gauss(h, 0.17, 0.2) : 0.05 * gauss(h, 0.15, 0.2)
  const depth = 0.46 * Math.pow(Math.max(0, 1 - h * h), 0.5) * (0.76 + 0.24 * (1 - h))
  return { inner: Math.min(inner, outer), outer, depth }
}

export function insideLung(side: number, x: number, y: number, z: number) {
  if (Math.sign(x) !== side) return false
  const ax = Math.abs(x)
  const b = baseY(ax)
  const h = (y - b) / (APEX - b)
  if (h <= 0 || h >= 1) return false
  const { inner, outer, depth } = section(side, h)
  const half = (outer - inner) / 2
  if (half <= 0 || depth <= 0) return false
  const t = (ax - (inner + outer) / 2) / half
  return Math.abs(t) ** 2.4 + (z / depth) ** 2 <= 1
}

// Point on the outer membrane. Returns fissure = true on the lobe dividing lines.
export function surfacePoint(rng: Rng) {
  for (;;) {
    const side = rng() < 0.52 ? -1 : 1
    const onBase = rng() < 0.08
    const h = onBase ? 0.002 : Math.pow(rng(), 1.05)
    const { inner, outer, depth } = section(side, h)
    const angle = rng() * Math.PI * 2
    const reach = onBase ? Math.sqrt(rng()) : 1
    const c = Math.cos(angle)
    const t = Math.sign(c) * Math.abs(c) ** (2 / 2.4) * reach
    const ax = (inner + outer) / 2 + (t * (outer - inner)) / 2
    const b = baseY(ax)
    const y = b + h * (APEX - b)
    const z = Math.sin(angle) * depth * reach

    const oblique = Math.abs(y - (-0.08 - 1.3 * z - 0.22 * (ax - 0.65)))
    const horizontal = side < 0 && z > 0.02 ? Math.abs(y - 0.13 + 0.06 * ax) : 1
    const d = Math.min(oblique, horizontal)
    if (d > 0.014 && d < 0.05) continue
    return { x: side * ax, y, z, fissure: d <= 0.014 }
  }
}

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const norm = (v: number[]) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

export function growAirways(rng: Rng): AirwayNode[] {
  const nodes: AirwayNode[] = []
  const add = (pos: number[], parent: AirwayNode | null) => {
    const node: AirwayNode = { pos, parent, children: [], len: 0, load: 0, gen: 0, radius: 0 }
    if (parent) parent.children.push(node)
    nodes.push(node)
    return node
  }
  const chain = (from: AirwayNode, to: number[], steps: number) => {
    let prev = from
    for (let i = 1; i <= steps; i++) {
      const k = i / steps
      prev = add(from.pos.map((v, j) => v + (to[j] - v) * k), prev)
    }
    return prev
  }

  const top = add([0, 1.46, 0.02], null)
  const carina = chain(top, CARINA, 16)

  const skeleton: Record<number, { hilum: number[]; lobes: number[][] }> = {
    // The right main bronchus is steeper and shorter than the left, as in real lungs.
    [-1]: { hilum: [-0.3, 0.24, 0.01], lobes: [[-0.58, 0.52, 0], [-0.66, 0.04, 0.14], [-0.56, -0.36, -0.1]] },
    [1]: { hilum: [0.38, 0.27, -0.01], lobes: [[0.64, 0.5, 0.02], [0.68, -0.24, -0.08]] },
  }

  for (const side of [-1, 1]) {
    const first = nodes.length
    const { hilum, lobes } = skeleton[side]
    const h = chain(carina, hilum, 6)
    lobes.forEach((lobe) => chain(h, lobe, 6))
    colonise(side, nodes.slice(first).concat(h), add, rng)
  }

  measure(nodes)
  return nodes
}

interface Attractor { p: number[]; node: AirwayNode; d: number }

function colonise(side: number, seeds: AirwayNode[], add: (pos: number[], parent: AirwayNode) => AirwayNode, rng: Rng) {
  const attractors: Attractor[] = []
  while (attractors.length < 1100) {
    const p = [side * (0.06 + rng() * 1.2), -1.15 + rng() * 2.3, -0.48 + rng() * 0.96]
    if (insideLung(side, p[0], p[1], p[2])) attractors.push({ p, node: seeds[0], d: Infinity })
  }
  const consider = (a: Attractor, node: AirwayNode) => {
    const d = dist(a.p, node.pos)
    if (d < a.d) { a.d = d; a.node = node }
  }
  attractors.forEach((a) => seeds.forEach((n) => consider(a, n)))

  const STEP = 0.052
  const KILL = 0.092
  let alive = attractors
  for (let iter = 0; iter < 110 && alive.length; iter++) {
    const pull = new Map<AirwayNode, number[]>()
    for (const a of alive) {
      if (a.d > 0.75) continue
      const dir = norm(a.p.map((v, i) => v - a.node.pos[i]))
      const sum = pull.get(a.node) || [0, 0, 0]
      pull.set(a.node, sum.map((v, i) => v + dir[i]))
    }
    const fresh: AirwayNode[] = []
    for (const [node, sum] of pull) {
      const dir = norm(sum.map((v) => v + (rng() - 0.5) * 0.22))
      const pos = node.pos.map((v, i) => v + dir[i] * STEP)
      if (node.children.some((c) => dist(c.pos, pos) < STEP * 0.45)) continue
      fresh.push(add(pos, node))
    }
    if (!fresh.length) break
    alive = alive.filter((a) => {
      fresh.forEach((n) => consider(a, n))
      return a.d > KILL
    })
  }
}

// Path length from the windpipe (drives growth and air flow) and branch radius
// (thicker where a branch feeds more of the lung).
function measure(nodes: AirwayNode[]) {
  let longest = 0
  for (const n of nodes) {
    n.len = n.parent ? n.parent.len + dist(n.pos, n.parent.pos) : 0
    longest = Math.max(longest, n.len)
    n.load = n.children.length ? 0 : 1
  }
  for (let i = nodes.length - 1; i > 0; i--) nodes[i].parent!.load += nodes[i].load
  const total = nodes[0].load
  for (const n of nodes) {
    n.gen = n.len / longest
    n.radius = 0.0035 + 0.074 * Math.pow(n.load / total, 0.52)
  }
}
