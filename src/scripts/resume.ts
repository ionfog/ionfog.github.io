document.querySelector('[data-print]')?.addEventListener('click', () => window.print())

function updatePanel(panel: HTMLElement) {
  if (document.documentElement.dataset.motion !== 'on') return
  panel.classList.remove('is-updating')
  void panel.offsetWidth
  panel.classList.add('is-updating')
}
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
      updatePanel(serviceDemo)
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
    })
  })
}

const upsDemo = document.querySelector<HTMLElement>('[data-demo="ups"]')
if (upsDemo) {
  const buttons = upsDemo.querySelectorAll<HTMLButtonElement>('button[data-scenario]')
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return
      updatePanel(upsDemo)
      const missing = button.dataset.scenario === 'missing'
      upsDemo.dataset.scenario = missing ? 'missing' : 'complete'
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
      upsDemo.querySelector('[data-signal]')?.setAttribute('d', missing ? 'M22 48H77M283 48H338' : 'M22 48H338')
      const updates: Record<string, string> = {
        '[data-middle-label]': missing ? '采样缺失' : '电池供电',
        '[data-ups-status]': missing ? '保持观察' : '人工复核',
        '[data-result-mark]': missing ? '…' : '↗',
        '[data-ups-explanation]': missing
          ? '不将无数据时段计入连续供电时间。'
          : '第 0、30、60 秒均有电池供电样本，进入人工复核。',
      }
      Object.entries(updates).forEach(([selector, text]) => {
        const element = upsDemo.querySelector(selector)
        if (element) element.textContent = text
      })
    })
  })
}

const navigationLinks = [...document.querySelectorAll<HTMLAnchorElement>('.main-nav a')]
const sections = [...document.querySelectorAll<HTMLElement>('main > section[id]')]
if ('IntersectionObserver' in window) {
  const visible = new Set<string>()
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visible.add(entry.target.id)
      else visible.delete(entry.target.id)
    })
    const active = sections.find((section) => visible.has(section.id))?.id
    navigationLinks.forEach((link) => {
      if (link.hash === `#${active}`) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }, { rootMargin: '-15% 0px -55% 0px', threshold: 0 })
  sections.forEach((section) => observer.observe(section))
}
