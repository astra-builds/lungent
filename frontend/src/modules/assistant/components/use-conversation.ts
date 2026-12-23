'use client'

import * as React from 'react'
import { resetAmbient, setAmbient } from '@/experience/store'
import { applyEvent, failed, newTurn, readEvents, unavailable, type Turn } from '../conversation'
import type { ResultContext } from '../result-context'
import type { Lang } from '../types'

const TIMEOUT_MS = 65_000

/** Holds the conversation in memory only: nothing is written to the device or a database. */
export function useConversation(context?: ResultContext) {
  const [turns, setTurns] = React.useState<Turn[]>([])
  const running = React.useRef<AbortController | null>(null)
  const nextId = React.useRef(1)
  const busy = turns.some((t) => t.result === null)

  React.useEffect(() => {
    setAmbient({ thinking: busy })
  }, [busy])
  React.useEffect(
    () => () => {
      running.current?.abort()
      resetAmbient()
    },
    []
  )

  const run = React.useCallback(async (turn: Turn, chosen: Lang) => {
    const controller = new AbortController()
    running.current = controller
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, TIMEOUT_MS)
    const update = (change: (t: Turn) => Turn) => setTurns((all) => all.map((t) => (t.id === turn.id && t.result === null ? change(t) : t)))
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: turn.question, locale: chosen, ...(context ? { context } : {}) }),
        signal: controller.signal,
      })
      if (response.status === 401) return update((t) => failed(t, { outcome: 'signed_out' }))
      if (response.status === 429) return update((t) => failed(t, unavailable('rate_limit')))
      if (!response.ok || !response.body) return update((t) => failed(t, unavailable('error')))
      for await (const event of readEvents(response.body)) update((t) => applyEvent(t, event))
      // A stream that ends without saying so was cut off.
      update((t) => failed(t, unavailable('error')))
    } catch {
      if (timedOut) update((t) => failed(t, unavailable('timeout')))
      else if (!controller.signal.aborted) update((t) => failed(t, { outcome: 'network' }))
    } finally {
      clearTimeout(timer)
    }
  }, [context])

  const ask = React.useCallback(
    (question: string, chosen: Lang) => {
      const turn = newTurn(nextId.current++, question, chosen)
      setTurns((all) => [...all, turn])
      void run(turn, chosen)
    },
    [run]
  )

  const stop = React.useCallback(() => {
    running.current?.abort()
    setTurns((all) => all.map((t) => (t.result === null ? failed(t, { outcome: 'stopped' }) : t)))
  }, [])

  const clear = React.useCallback(() => {
    running.current?.abort()
    setTurns([])
  }, [])

  return { turns, busy, ask, stop, clear }
}
