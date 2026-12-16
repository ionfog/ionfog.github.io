import { mountFlow } from './flow'
import { mountWheel } from './wheel'

const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
const lens = document.querySelector<HTMLElement>('.pointer-lens')
const field = document.querySelector<HTMLCanvasElement>('#global-field')
const progress = document.querySelector<HTMLElement>('.scroll-progress')
let enabled = false
let lensTimer = 0
let hovered: HTMLElement | null = null
function setHovered(el: HTMLElement | null) {
  if (hovered === el) return
  hovered?.classList.remove('is-pointed')
  el?.classList.add('is-pointed')
  hovered = el
}
root.classList.add('js')

const flow = mountFlow(field)
const enableWheel = mountWheel()
function setMotion(on: boolean) {
  enabled = on
  root.dataset.motion = on ? 'on' : 'off'
  flow.enabled(on)
  enableWheel(on)
  if (!on) {
    hidePointer()
    clearTap()
  }
  document.dispatchEvent(new Event('ionfog:motion'))
}
let tapped: HTMLElement | null = null
let tapTimer = 0
function clearTap() {
  window.clearTimeout(tapTimer)
  tapped?.classList.remove('is-tapped')
  tapped = null
}
function hidePointer() {
  setHovered(null)
  clearTimeout(lensTimer)
  lens?.classList.remove('is-visible', 'is-type', 'is-action', 'is-drawing')
  flow.leave()
}
setMotion(!reduced.matches)
reduced.addEventListener('change', event => setMotion(!event.matches))
document.addEventListener('pointermove', event => {
  if (!enabled || !event.isPrimary || !(event.target instanceof Element)) return
  const target = event.target
  if (target.closest('.site-header, .segmented, .scrubber, .playback, .step-list, .project-record summary, .shape-switcher') ||
      (event.buttons && !target.closest('[data-sculpture]') && window.getSelection()?.type === 'Range')) {
    hidePointer()
    return
  }
  // Let the browser distinguish a tap from touch scrolling before reacting.
  if (event.pointerType === 'touch' && !target.closest('[data-sculpture]')) return
  flow.point(event.clientX, event.clientY, event.pointerType === 'touch')
  if (!finePointer.matches || event.pointerType !== 'mouse' || !lens) return
  const next = target.closest<HTMLElement>('.invert-surface[href], .button')
  if (next && next !== hovered && next.matches('.button')) position(next, event)
  setHovered(next)
  lens.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)'
  lens.classList.add('is-visible')
  clearTimeout(lensTimer)
  lensTimer = window.setTimeout(() => lens.classList.remove('is-visible'), 1150)
  lens.classList.toggle('is-action', !!target.closest('a,button,summary,[data-invert],[data-kinetic],[data-sculpture]'))
  lens.classList.toggle('is-type', !!target.closest('[data-kinetic]'))
  lens.classList.toggle('is-drawing', !!target.closest('[data-sculpture]'))
}, { passive: true })
document.documentElement.addEventListener('pointerleave', hidePointer)
window.addEventListener('blur', hidePointer)
document.addEventListener('pointercancel', hidePointer, { passive: true })
document.addEventListener('lostpointercapture', hidePointer, true)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hidePointer(); clearTap() }
})
// Start feedback for a confirmed click. Touch scrolling and text selections
// can also start with pointerdown, without ever activating a control.
document.addEventListener('click', event => {
  if (!enabled || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const target = event.target as Element
  if (target.closest('[data-sculpture],[data-scatter],[data-print],.scrubber,.playback,.step-list')) return
  const action = target.closest('button,a,summary')
  if (!action && !window.getSelection()?.isCollapsed) return
  if (target.closest('[data-shape][aria-pressed="true"]')) return
  let x = event.clientX, y = event.clientY
  if (event.detail === 0) {
    if (!action) return
    const rect = action.getBoundingClientRect()
    x = rect.x + rect.width / 2
    y = rect.y + rect.height / 2
  }
  const overText = target.closest('p,dd,dt,.article-body,.project-demo,li,h1,h2,h3')
  if (action && target.closest('.segmented,summary,.site-header,.shape-switcher,.skill-card')) return
  flow.ripple(x, y, action ? .53 : overText ? .36 : 1)
}, { capture: true, passive: true })
document.addEventListener('ionfog:burst', e => {
  const { x, y } = (e as CustomEvent).detail
  flow.ripple(x, y, 1.45)
})
document.addEventListener('focusin', event => {
  const item = event.target as HTMLElement
  if (enabled && item.matches(':focus-visible') && !item.closest('.segmented, .scrubber, .playback, .step-list, .shape-switcher, summary, .site-header')) {
    const bounds = item.getBoundingClientRect()
    flow.point(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, false)
  }
})

// The target stays put. Keep the reveal origin fixed throughout one hover.
function position(element: HTMLElement, event: MouseEvent) {
  const box = element.getBoundingClientRect()
  element.style.setProperty('--mx', (event.clientX - box.left) + 'px')
  element.style.setProperty('--my', (event.clientY - box.top) + 'px')
}
document.addEventListener('click', event => {
  if (!enabled || !('pointerType' in event) || event.pointerType !== 'touch') return
  const el = (event.target as Element).closest<HTMLElement>('.button')
  if (!el || el.hasAttribute('data-print')) return
  clearTap()
  position(el, event)
  tapped = el
  el.classList.add('is-tapped')
  tapTimer = window.setTimeout(clearTap, 320)
}, { passive: true })
document.addEventListener('pointerdown', clearTap, { passive: true })
function onScroll() {
  if (hovered || lens?.classList.contains('is-visible')) hidePointer()
  if (tapped) clearTap()
  flow.scroll(window.scrollY)
  updateProgress()
}
function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight
  if (progress) progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / (max || 1))) + ')'
}
document.addEventListener('toggle', updateProgress, true)
window.addEventListener('scroll', onScroll, { passive: true })
window.addEventListener('resize', () => { flow.resize(); onScroll() })
onScroll()
if (enabled) requestAnimationFrame(() => flow.arrive())

// Keep link activation native. No delayed navigation or opaque cover can
// outlive a canceled navigation or a history restoration.
window.addEventListener('pagehide', () => { hidePointer(); clearTap() })
window.addEventListener('pageshow', e => {
  if (e.persisted) setMotion(!reduced.matches)
  onScroll()
})
