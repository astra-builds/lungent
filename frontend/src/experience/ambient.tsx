'use client'

// The lungs live in the root layout, so they stay alive and reshape as you move
// between pages. The 3D code loads after the page is already usable.
import * as React from 'react'

export function AmbientStage() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false
    import('./engine')
      .then(({ startEngine }) => {
        // The address bar is read every frame, so staging follows every kind of navigation.
        if (!cancelled && canvasRef.current) stop = startEngine(canvasRef.current, () => window.location.pathname)
      })
      .catch((error) => console.warn('[Lungent] Background could not load', error))
    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  return <canvas ref={canvasRef} className="xp-stage" aria-hidden="true" />
}
