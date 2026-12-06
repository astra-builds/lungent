// Remembers answers for a while so repeat searches are instant and PubMed is
// asked as little as possible.
export function createCache<T>(ttlMs: number, max = 300, now: () => number = Date.now) {
  const store = new Map<string, { at: number; value: T }>()
  return {
    get(key: string): T | undefined {
      const hit = store.get(key)
      if (!hit) return undefined
      if (now() - hit.at > ttlMs) {
        store.delete(key)
        return undefined
      }
      return hit.value
    },
    set(key: string, value: T) {
      if (store.size >= max) store.delete(store.keys().next().value as string)
      store.set(key, { at: now(), value })
    },
  }
}
