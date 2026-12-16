document.querySelector('[data-print]')?.addEventListener('click', () => window.print())

const animations = new WeakMap<HTMLElement, Animation[]>()
function updatePanel(panel: HTMLElement) {
  if (document.documentElement.dataset.motion !== 'on' || !panel.animate) return
  for (const a of animations.get(panel) ?? []) a.cancel()
  const actions: Animation[] = []
  const play = (selector: string, keys: Keyframe[], duration: number, delay = 0) => {
    panel.querySelectorAll(selector).forEach((element, i) => {
      actions.push(element.animate(keys, {
        duration, delay: delay + i * 68, easing: 'cubic-bezier(.22,.7,.25,1)', fill: 'backwards',
      }))
    })
  }
  if (panel.dataset.demo === 'service') {
    play('.dependency-line > i', [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 380)
    play('.dependency-line > b', [{ scale: '.65' }, { scale: '1.25', offset: .55 }, { scale: '1' }], 420, 85)
    play('.http-status', [{ transform: 'translateY(5px)', opacity: .56 }, { transform: 'none', opacity: 1 }], 330, 110)
  } else {
    play('[data-signal]', [{ strokeDasharray: '1', strokeDashoffset: '1' }, { strokeDasharray: '1', strokeDashoffset: '0' }], 625)
    play('.telemetry-chart circle', [{ transform: 'scale(.45)' }, { transform: 'scale(1.28)', offset: .58 }, { transform: 'scale(1)' }], 400, 90)
    play('[data-ups-status]', [{ opacity: .48 }, { opacity: 1 }], 300)
  }
  animations.set(panel, actions)
}
const demos = document.querySelectorAll<HTMLElement>('[data-demo]')
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const panel = entry.target as HTMLElement
      if (!entry.isIntersecting || entry.intersectionRatio < .15) continue
      observer.unobserve(panel)
      if (entry.boundingClientRect.top > 0 && !panel.contains(document.activeElement)) updatePanel(panel)
    }
  }, { threshold: .15 })
  demos.forEach(panel => observer.observe(panel))
}
function stopDemos() {
  demos.forEach(panel => {
    for (const animation of animations.get(panel) ?? []) animation.cancel()
    animations.delete(panel)
  })
}
document.addEventListener('ionfog:motion', stopDemos)
window.addEventListener('pagehide', stopDemos)
window.addEventListener('beforeprint', stopDemos)
const serviceDemo = document.querySelector<HTMLElement>('[data-demo="service"]')
if (serviceDemo) {
  const buttons = serviceDemo.querySelectorAll<HTMLButtonElement>('[data-phase]')
  const announcements: Record<string, string> = {
    normal: '正常阶段的检查基线',
    interrupted: '依赖中断阶段的演练预期',
    recovered: '依赖恢复阶段的验收方法',
  }
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return
      const phase = button.dataset.phase ?? 'normal'
      const interrupted = phase === 'interrupted'
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
      serviceDemo.querySelectorAll<HTMLElement>('[data-liveness], [data-readiness], [data-business]').forEach((status) => {
        const liveness = status.hasAttribute('data-liveness')
        status.textContent = interrupted ? (liveness ? 'HTTP 200' : 'HTTP 503') : (phase === 'normal' ? '建立基线' : '原路径复核')
        status.classList.toggle('is-warning', interrupted && !liveness)
        status.classList.toggle('is-ok', !interrupted || liveness)
      })
      serviceDemo.querySelector('[data-dependency-line]')?.classList.toggle('is-interrupted', interrupted)
      const symbol = serviceDemo.querySelector('[data-dependency-symbol]')
      if (symbol) symbol.textContent = interrupted ? '×' : '✓'
      const announcement = serviceDemo.querySelector('[data-phase-announcement]')
      if (announcement) announcement.textContent = announcements[phase]
      updatePanel(serviceDemo)
    })
  })
}

const upsDemo = document.querySelector<HTMLElement>('[data-demo="ups"]')
if (upsDemo) {
  const buttons = upsDemo.querySelectorAll<HTMLButtonElement>('button[data-scenario]')
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return
      const missing = button.dataset.scenario === 'missing'
      upsDemo.dataset.scenario = missing ? 'missing' : 'complete'
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
      upsDemo.querySelector('[data-signal]')?.setAttribute('d', missing ? 'M22 48H77M283 48H338' : 'M22 48H338')
      const updates: Record<string, string> = {
        '[data-middle-label]': missing ? '采样缺失' : '电池供电',
        '[data-ups-status]': missing ? '保持观察' : '人工复核',
        '[data-result-mark]': missing ? '…' : '↗',
      }
      Object.entries(updates).forEach(([selector, text]) => {
        const element = upsDemo.querySelector(selector)
        if (element) element.textContent = text
      })
      updatePanel(upsDemo)
    })
  })
}

// The section at the reading line owns the header indicator, including on
// short landscape screens where two or more sections share the viewport.
const header = document.querySelector<HTMLElement>('.site-header')
const sections = Array.from(document.querySelectorAll<HTMLAnchorElement>('.main-nav a[href^="#"]'))
  .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
let active: HTMLAnchorElement | undefined
let navFrame = 0

function updateNavigation() {
  navFrame = 0
  const readingLine = (header?.offsetHeight ?? 0) + Math.min(160, Math.max(56, innerHeight * .21))
  let next = sections[0]?.link
  for (const { link, section } of sections) {
    if (!section) continue
    const heading = section.querySelector('.section-title-row') ?? section
    if (heading.getBoundingClientRect().top <= readingLine + 4) next = link
  }
  if (next === active) return
  active?.removeAttribute('aria-current')
  active = next
  active?.setAttribute('aria-current', 'location')
}
function scheduleNavigation() {
  if (!navFrame) navFrame = requestAnimationFrame(updateNavigation)
}
updateNavigation()
for (const type of ['scroll', 'pageshow', 'resize', 'hashchange']) {
  window.addEventListener(type, scheduleNavigation, { passive: true })
}
document.fonts.ready.then(scheduleNavigation)
document.addEventListener('toggle', scheduleNavigation, true)
