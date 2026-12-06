// A small in-memory sliding window. On serverless hosting each instance counts
// separately, so this slows abuse rather than guaranteeing a ceiling.

export interface Rule {
  limit: number
  windowMs: number
}

export function createRateLimiter(rules: Rule[], now: () => number = Date.now) {
  const hits = new Map<string, number[]>()
  const longest = Math.max(...rules.map((r) => r.windowMs))

  return function take(key: string): { ok: true } | { ok: false; retryAfter: number } {
    const time = now()
    if (hits.size > 5000) for (const [k, list] of hits) if (time - list[list.length - 1] > longest) hits.delete(k)
    const list = (hits.get(key) ?? []).filter((t) => time - t < longest)
    for (const { limit, windowMs } of rules) {
      const recent = list.filter((t) => time - t < windowMs)
      if (recent.length >= limit) return { ok: false, retryAfter: Math.ceil((recent[0] + windowMs - time) / 1000) }
    }
    list.push(time)
    hits.set(key, list)
    return { ok: true }
  }
}
