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
    document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach(el => el.style.removeProperty('translate'))
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el => el.classList.add('is-visible'))
  }
  document.dispatchEvent(new Event('ionfog:motion'))
}
function hidePointer() {
  setHovered(null)
  clearTimeout(lensTimer)
  lens?.classList.remove('is-visible')
  flow.leave()
}
setMotion(!reduced.matches)
reduced.addEventListener('change', event => setMotion(!event.matches))
document.addEventListener('pointermove', event => {
  if (!enabled || !event.isPrimary) return
  const target = event.target as Element
  flow.point(event.clientX, event.clientY, event.pointerType === 'touch')
  if (!finePointer.matches || event.pointerType !== 'mouse' || !lens) return
  setHovered(target.closest<HTMLElement>('.invert-surface, .button'))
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
// Start feedback for a confirmed click. Touch scrolling and text selections
// can also start with pointerdown, without ever activating a control.
document.addEventListener('click', event => {
  if (!enabled || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const target = event.target as Element
  if (target.closest('[data-sculpture],[data-scatter],[data-print]')) return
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
  const overText = target.closest('p,dd,dt,.article-body,.project-demo,li')
  flow.ripple(x, y, action ? .68 : overText ? .59 : 1)
}, { capture: true, passive: true })
document.addEventListener('ionfog:burst', e => {
  const { x, y } = (e as CustomEvent).detail
  flow.ripple(x, y, 1.45)
})
document.addEventListener('focusin', event => {
  const item = event.target as HTMLElement
  if (enabled && item.matches(':focus-visible')) {
    const bounds = item.getBoundingClientRect()
    flow.point(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, false)
  }
})

for (const el of document.querySelectorAll<HTMLElement>('[data-magnetic]')) {
  el.addEventListener('pointermove', e => {
    if (!enabled || !finePointer.matches || e.pointerType !== 'mouse') return
    const b = el.getBoundingClientRect()
    const mx = Math.max(-5, Math.min(5, (e.clientX - b.left - b.width / 2)*.12))
    const my = Math.max(-4, Math.min(4, (e.clientY - b.top - b.height / 2)*.16))
    el.style.translate = mx + 'px ' + my + 'px'
  })
  el.addEventListener('pointerleave', () => { el.style.removeProperty('translate') })
}
for (const el of document.querySelectorAll<HTMLElement>('[data-invert], .button, [data-kinetic]')) {
  function position(e: PointerEvent) {
    if (!enabled) return
    const b = el.getBoundingClientRect()
    el.style.setProperty('--mx', (e.clientX - b.left) + 'px')
    el.style.setProperty('--my', (e.clientY - b.top) + 'px')
  }
  el.addEventListener('pointermove', position)
  el.addEventListener('click', e => {
    if (!(e instanceof PointerEvent) || e.pointerType !== 'touch' || !enabled) return
    position(e)
    el.classList.add('is-tapped')
    setTimeout(() => el.classList.remove('is-tapped'), 520)
  }, { passive: true })
  el.addEventListener('pointercancel', () => el.classList.remove('is-tapped'))
}
const revealing = document.querySelectorAll<HTMLElement>('[data-reveal]')
if ('IntersectionObserver' in window && enabled) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      const el = entry.target as HTMLElement
      el.classList.add('is-visible')
      reveal.unobserve(el)
    }
  }, { threshold: .025, rootMargin: '0px 0px 45px' })
  for (const el of revealing) {
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-visible')
    else { el.classList.add('will-reveal'); reveal.observe(el) }
  }
} else revealing.forEach(el => el.classList.add('is-visible'))
function onScroll() {
  setHovered(null)
  lens?.classList.remove('is-visible')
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
window.addEventListener('pagehide', hidePointer)
window.addEventListener('pageshow', e => {
  if (e.persisted) setMotion(!reduced.matches)
  onScroll()
})
