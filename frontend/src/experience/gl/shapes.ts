// Every particle owns one position in each shape, so the same matter can flow
// from lungs to voice to open air to air sacs and back.
import { makeRng, growAirways, surfacePoint, type AirwayNode, type Rng } from './anatomy'

const TAU = Math.PI * 2

function unitVector(rng: Rng) {
  const z = rng() * 2 - 1
  const a = rng() * TAU
  const r = Math.sqrt(1 - z * z)
  return [r * Math.cos(a), r * Math.sin(a), z]
}

function tubePoint(a: number[], b: number[], radius: number, k: number, rng: Rng) {
  const axis = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const len = Math.hypot(...axis) || 1
  const d = axis.map((v) => v / len)
  let side = unitVector(rng)
  const along = side[0] * d[0] + side[1] * d[1] + side[2] * d[2]
  side = side.map((v, i) => v - d[i] * along)
  const sl = Math.hypot(...side) || 1
  return a.map((v, i) => v + axis[i] * k + (side[i] / sl) * radius)
}

function lungCloud(count: number, nodes: AirwayNode[], rng: Rng) {
  const edges = nodes.slice(1)
  const cumulative: number[] = []
  let total = 0
  for (const n of edges) {
    total += Math.hypot(...n.pos.map((v, i) => v - n.parent!.pos[i])) * (n.radius + 0.007)
    cumulative.push(total)
  }
  const pickEdge = () => {
    const target = rng() * total
    let lo = 0
    let hi = cumulative.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cumulative[mid] < target) lo = mid + 1
      else hi = mid
    }
    return edges[lo]
  }
  const leaves = nodes.filter((n) => !n.children.length)
  const trachea = nodes.slice(0, 17)

  const position = new Float32Array(count * 3)
  const info = new Float32Array(count * 4) // gen, kind, seed, size
  for (let i = 0; i < count; i++) {
    const roll = rng()
    let p: number[], gen: number, kind: number
    let size = 0.65 + rng() * 0.7
    if (roll < 0.5) {
      const n = pickEdge()
      const k = rng()
      p = tubePoint(n.parent!.pos, n.pos, n.radius * (0.85 + rng() * 0.2), k, rng)
      gen = n.parent!.gen + (n.gen - n.parent!.gen) * k
      kind = 0
    } else if (roll < 0.514) {
      // Cartilage rings of the windpipe.
      const ring = Math.floor(rng() * 13)
      const y = 1.42 - ring * 0.064
      const a = rng() * TAU
      p = [Math.cos(a) * 0.092, y + (rng() - 0.5) * 0.012, 0.015 + Math.sin(a) * 0.092]
      const nearest = trachea.reduce((best, n) => (Math.abs(n.pos[1] - y) < Math.abs(best.pos[1] - y) ? n : best))
      gen = nearest.gen
      kind = 0
      size *= 0.8
    } else if (roll < 0.68) {
      const leaf = leaves[Math.floor(rng() * leaves.length)]
      const spread = Math.pow(rng(), 0.5) * 0.05
      p = unitVector(rng).map((v, j) => leaf.pos[j] + v * spread)
      gen = leaf.gen
      kind = 1
    } else {
      const s = surfacePoint(rng)
      p = [s.x, s.y, s.z]
      gen = 0.62 + rng() * 0.38
      kind = s.fissure ? 3 : 2
      if (!s.fissure) size *= 0.85
    }
    position.set(p, i * 3)
    info.set([gen, kind, rng(), size], i * 4)
  }
  return { position, info }
}

function voiceOrb(count: number, rng: Rng) {
  const out = new Float32Array(count * 3)
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < count; i++) {
    let p: number[]
    if (rng() < 0.74) {
      const j = Math.floor(rng() * count)
      const y = 1 - (2 * (j + 0.5)) / count
      const r = Math.sqrt(1 - y * y)
      const radius = 0.9 + (rng() < 0.12 ? -rng() * 0.45 : 0)
      p = [Math.cos(j * golden) * r * radius, y * radius, Math.sin(j * golden) * r * radius]
    } else {
      const ring = Math.floor(rng() * 3)
      const a = rng() * TAU
      const radius = 1.18 + ring * 0.17 + (rng() - 0.5) * 0.025
      const tilt = [0.42, -0.65, 1.2][ring]
      p = [Math.cos(a) * radius, Math.sin(a) * radius * Math.sin(tilt), Math.sin(a) * radius * Math.cos(tilt)]
    }
    out.set(p, i * 3)
  }
  return out
}

function openAir(count: number, rng: Rng) {
  const out = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    out.set([(rng() - 0.5) * 8, (rng() - 0.5) * 4.4, -2.6 + rng() * 4.8], i * 3)
  }
  return out
}

function airSacs(count: number, rng: Rng) {
  const sacs = [
    [0, 0.05, 0, 0.42], [0.55, 0.32, 0.1, 0.33], [-0.55, 0.28, -0.05, 0.34], [0.4, -0.45, 0.2, 0.36],
    [-0.42, -0.42, 0.15, 0.33], [0.02, 0.66, -0.18, 0.28], [0.02, -0.82, -0.05, 0.27], [0.92, -0.12, -0.2, 0.25],
    [-0.94, -0.1, 0.05, 0.26], [0.1, -0.05, 0.55, 0.24], [-0.38, 0.72, 0.15, 0.2], [0.72, -0.68, -0.05, 0.2],
  ]
  const duct = [[-0.9, 1.75, -0.2], [-0.45, 1.2, -0.1], [-0.12, 0.8, -0.05], [0, 0.35, 0]]
  const out = new Float32Array(count * 3)
  const weights = sacs.map((s) => s[3] * s[3])
  const sum = weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < count; i++) {
    const roll = rng()
    let p: number[]
    if (roll < 0.09) {
      const seg = Math.floor(rng() * 3)
      p = tubePoint(duct[seg], duct[seg + 1], 0.085, rng(), rng)
    } else {
      let target = rng() * sum
      let k = 0
      while (target > weights[k]) target -= weights[k++]
      const [x, y, z, r] = sacs[k]
      let u = unitVector(rng)
      if (roll > 0.72) {
        // Capillary loops wrapped round the sac, where gas crosses over.
        const loop = Math.floor(rng() * 4)
        const a = rng() * TAU
        const t = loop * 0.8 + k
        u = [Math.cos(a), Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t)]
        const wobble = 1.045 + Math.sin(a * 9 + loop) * 0.025
        u = u.map((v) => v * wobble)
      }
      p = [x + u[0] * r, y + u[1] * r, z + u[2] * r]
    }
    out.set(p, i * 3)
  }
  return out
}

function airwayLines(nodes: AirwayNode[]) {
  const position = new Float32Array((nodes.length - 1) * 6)
  const gen = new Float32Array((nodes.length - 1) * 2)
  nodes.slice(1).forEach((n, i) => {
    position.set(n.parent!.pos, i * 6)
    position.set(n.pos, i * 6 + 3)
    gen.set([n.parent!.gen, n.gen], i * 2)
  })
  return { position, gen }
}

export function buildShapes(count: number, seed = 11) {
  const rng = makeRng(seed)
  const nodes = growAirways(rng)
  const lung = lungCloud(count, nodes, rng)
  return {
    count,
    position: lung.position,
    info: lung.info,
    orb: voiceOrb(count, rng),
    air: openAir(count, rng),
    sacs: airSacs(count, rng),
    lines: airwayLines(nodes),
  }
}
