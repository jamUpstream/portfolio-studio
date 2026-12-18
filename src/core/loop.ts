export function startLoop(frame: (deltaSeconds: number) => void): () => void {
  let previous: number | undefined
  let pending: number | undefined

  function tick(now: number) {
    const elapsed = now - (previous ?? now)
    previous = now
    // Schedule first so frame() can stop the loop even from inside a tick.
    pending = requestAnimationFrame(tick)
    frame(Math.min(elapsed, 50) / 1000)
  }

  function pause() {
    if (pending !== undefined) cancelAnimationFrame(pending)
    pending = undefined
    previous = undefined
  }

  function syncVisibility() {
    if (document.hidden) pause()
    else if (pending === undefined) pending = requestAnimationFrame(tick)
  }

  document.addEventListener('visibilitychange', syncVisibility)
  syncVisibility()
  return () => {
    document.removeEventListener('visibilitychange', syncVisibility)
    pause()
  }
}
