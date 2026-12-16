// A short, critically damped response for stepped mouse wheels. Precision
// scrolling, pinch zoom, touch, keyboard and nested scrollers keep native input.
export function mountWheel() {
  let active = false
  let frame = 0
  let requested = 0
  let position = 0
  let velocity = 0
  let previousTime = 0
  let written = 0
  let limit = 0
  let nativeUntil = 0

  function cancel() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    velocity = 0
  }

  function tick(now: number) {
    frame = 0
    if (!active || document.hidden || Math.abs(scrollY - written) > 1) {
      velocity = 0
      return
    }
    const dt = Math.min(.055, Math.max(.001, (now - previousTime) * .001))
    previousTime = now
    const gap = position - requested
    // Solve the spring for the elapsed time so high refresh rates and dropped
    // frames travel exactly the same distance without overshoot.
    const omega = 32
    const decay = Math.exp(-omega * dt)
    const slope = velocity + omega * gap
    const nextGap = (gap + slope * dt) * decay
    velocity = (velocity - omega * slope * dt) * decay
    const done = Math.abs(nextGap) < .5 || nextGap * gap <= 0
    position = done ? requested : requested + nextGap
    window.scrollTo({ top: position, behavior: 'instant' })
    written = scrollY
    if (!done) frame = requestAnimationFrame(tick)
    else velocity = 0
  }

  function wheel(e: WheelEvent) {
    if (!active || e.defaultPrevented || !e.cancelable || e.ctrlKey || e.metaKey ||
        e.altKey || e.shiftKey || !e.deltaY || e.deltaX || (window.visualViewport?.scale ?? 1) !== 1) {
      cancel()
      return
    }
    const now = performance.now()
    const mode = e.deltaMode
    if (mode === WheelEvent.DOM_DELTA_PIXEL) {
      if (Math.abs(e.deltaY) < 45 || !Number.isInteger(e.deltaY)) nativeUntil = now + 180
      if (now < nativeUntil) { cancel(); return }
    }
    for (const el of e.composedPath()) {
      if (el === document.body || el === document.documentElement) break
      if (!(el instanceof HTMLElement)) continue
      if (el.isContentEditable || el.matches('input,select,textarea,dialog') ||
          (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY))) {
        cancel()
        return
      }
    }
    const delta = e.deltaY * (mode === WheelEvent.DOM_DELTA_LINE ? 32 : mode === WheelEvent.DOM_DELTA_PAGE ? innerHeight : 1)
    if (!frame || Math.abs(scrollY - written) > 1 || (requested - position) * delta < 0) {
      cancel()
      written = requested = position = scrollY
      previousTime = now - 8
    }
    limit = Math.max(0, document.documentElement.scrollHeight - innerHeight)
    requested = Math.max(0, Math.min(limit, requested + delta))
    if (requested === position) { cancel(); return }
    e.preventDefault()
    if (!frame) frame = requestAnimationFrame(tick)
  }

  for (const event of ['pointerdown', 'touchstart', 'keydown', 'hashchange', 'resize', 'blur', 'pagehide']) {
    window.addEventListener(event, cancel, { capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', cancel)
  document.addEventListener('toggle', cancel, true)
  return (on: boolean) => {
    if (active === on) return
    active = on
    if (on) window.addEventListener('wheel', wheel, { passive: false })
    else {
      cancel()
      window.removeEventListener('wheel', wheel)
    }
  }
}
