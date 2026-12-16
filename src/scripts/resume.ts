document.querySelector('[data-print]')?.addEventListener('click', () => window.print())

const animations = new WeakMap<HTMLElement, Animation[]>()
function updatePanel(panel: HTMLElement) {
  if (document.documentElement.dataset.motion !== 'on' || !panel.animate || document.hidden) return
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
    play('.sample-chart > circle, .sample-chart > g:not([data-sample-marker]) > circle', [{ transform: 'scale(.45)' }, { transform: 'scale(1.28)', offset: .58 }, { transform: 'scale(1)' }], 400, 90)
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
  const panel = serviceDemo
  const phases = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-phase]'))
  const play = panel.querySelector<HTMLButtonElement>('[data-play]')!
  const labels = ['正常阶段的检查基线', '依赖中断阶段的演练预期', '依赖恢复阶段的验收方法']
  let timer = 0
  let current = 1
  let paused = false

  function setPlayback(playing: boolean) {
    window.clearTimeout(timer)
    timer = 0
    panel.toggleAttribute('data-playing', playing)
    play.querySelector('[data-play-label]')!.textContent = playing ? '暂停演示' : paused ? '继续演示' : '连续演示'
    play.setAttribute('aria-label', playing ? '暂停演示' : paused ? '继续演示' : '播放三个演练阶段')
  }
  function select(index: number, animate = true) {
    current = index
    const interrupted = index === 1
    panel.dataset.stage = String(index)
    panel.querySelector('[data-phase-counter]')!.textContent = '0' + (index + 1) + ' / 03'
    phases.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)))
    panel.querySelectorAll<HTMLElement>('.http-status').forEach(status => {
      const warning = interrupted && !status.hasAttribute('data-liveness')
      status.textContent = interrupted ? (warning ? 'HTTP 503' : 'HTTP 200') : (index === 0 ? '建立基线' : '原路径复核')
      status.classList.toggle('is-warning', warning)
      status.classList.toggle('is-ok', !warning)
    })
    panel.querySelector('[data-dependency-line]')!.classList.toggle('is-interrupted', interrupted)
    panel.querySelector('[data-dependency-symbol]')!.textContent = interrupted ? '×' : '✓'
    panel.querySelector('[data-phase-announcement]')!.textContent = labels[index]
    if (animate) updatePanel(panel)
  }
  function advance() {
    timer = window.setTimeout(() => {
      select(current + 1)
      if (current === phases.length - 1) setPlayback(false)
      else advance()
    }, 2200)
  }
  function pause() {
    if (!timer) return
    paused = true
    setPlayback(false)
  }
  phases.forEach((button, index) => button.addEventListener('click', () => {
    paused = false
    setPlayback(false)
    if (current !== index) select(index)
  }))
  play.addEventListener('click', () => {
    if (timer) { pause(); return }
    if (!paused) select(0)
    paused = false
    setPlayback(true)
    advance()
  })
  select(1, false)
  window.addEventListener('pagehide', pause)
  window.addEventListener('beforeprint', pause)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause() }).observe(panel)
  }
}

const upsDemo = document.querySelector<HTMLElement>('[data-demo="ups"]')
if (upsDemo) {
  const panel = upsDemo
  const buttons = panel.querySelectorAll<HTMLButtonElement>('button[data-scenario]')
  const slider = panel.querySelector<HTMLInputElement>('[data-time]')!
  const elapsed = panel.querySelector<HTMLOutputElement>('[data-elapsed]')!
  const caption = panel.querySelector<HTMLElement>('[data-caption]')!
  const marker = panel.querySelector<SVGGElement>('[data-sample-marker]')!
  const result = panel.querySelector<HTMLElement>('[data-ups-status]')!
  const mark = panel.querySelector<HTMLElement>('[data-result-mark]')!
  function seek() {
    const t = slider.valueAsNumber
    const missing = panel.dataset.scenario === 'missing'
    const final = t === 60
    const review = final && !missing
    panel.toggleAttribute('data-early', !final)
    panel.toggleAttribute('data-review', review)
    elapsed.value = t + ' s'
    slider.setAttribute('aria-valuetext', t + ' 秒')
    slider.style.setProperty('--position', (t / 60 * 100) + '%')
    marker.setAttribute('transform', 'translate(' + (22 + 316 * t / 60) + ' 0)')
    caption.textContent = final ? '第 60 秒的程序判断' : '第 ' + t + ' 秒的回放进度'
    const status = !final ? '回放中' : review ? '人工复核' : '保持观察'
    if (result.textContent !== status) result.textContent = status
    mark.textContent = review ? '↗' : '…'
  }
  slider.addEventListener('input', seek)
  buttons.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    const missing = button.dataset.scenario === 'missing'
    panel.dataset.scenario = missing ? 'missing' : 'complete'
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)))
    panel.querySelector('[data-signal]')!.setAttribute('d', missing ? 'M22 48H77M283 48H338' : 'M22 48H338')
    panel.querySelector('[data-middle-label]')!.textContent = missing ? '采样缺失' : '电池供电'
    seek()
    updatePanel(panel)
  }))
  seek()
  window.addEventListener('pageshow', seek)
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
