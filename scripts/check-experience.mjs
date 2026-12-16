// Run after npm run build with Playwright available. Optional arguments
// select a preview URL and a locally installed Chromium channel.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = new URL('/resume/', process.argv[2] || 'http://127.0.0.1:4321')
const browser = await chromium.launch({ channel: process.argv[3] || 'chrome' })
const errors = []
try {
  for (const [width, height] of [[1080, 610], [390, 844], [844, 390]]) {
    const mobile = width === 390
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile })
    page.setDefaultTimeout(6500)
    page.on('pageerror', e => errors.push(e.message))
    const activate = sel => mobile ? page.locator(sel).tap() : page.locator(sel).click()
    await page.goto(url.href)
    await page.evaluate(() => document.fonts.ready)
    for (const id of ['skills', 'projects', 'about']) {
      await activate('nav [href="#' + id + '"]')
      await page.waitForFunction(id => {
        const marker = document.querySelector('.main-nav [aria-current="location"]')
        if (marker?.hash !== '#' + id) return false
        if (id === 'about') return scrollY < 1
        const heading = document.getElementById(id + '-heading').getBoundingClientRect()
        const top = document.querySelector('.site-header').getBoundingClientRect().bottom
        return heading.top >= top && heading.top < top + 100
      }, id)
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await activate('nav [href="#skills"]')
    await activate('.skill-card:nth-child(3)')
    await page.waitForFunction(() => location.hash === '#project-ups')
    const gap = await page.evaluate(() => document.querySelector('#project-ups').getBoundingClientRect().top -
      document.querySelector('.site-header').getBoundingClientRect().bottom)
    assert.ok(gap >= 12 && gap < 35, 'Visible project heading')
    const positions = () => page.evaluate(() => ['.ups-demo .segmented', '.closing', '.replay-result'].map(s =>
      Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY)))
    const before = await positions()
    for (const [state, label] of [['complete', '人工复核'], ['missing', '保持观察']]) {
      await activate('button[data-scenario="' + state + '"]')
      assert.equal(await page.locator('[data-ups-status]').innerText(), label)
      assert.deepEqual(await positions(), before, 'UPS results must not shift the page')
    }
    await page.locator('#project-service summary').focus()
    await page.keyboard.press('Enter')
    assert.ok(await page.locator('#project-service details').evaluate(el => el.open))
    await page.keyboard.press('Space')
    assert.ok(!await page.locator('#project-service details').evaluate(el => el.open))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await page.close()
    console.log('PASS navigation, project controls and keyboard', width, height)
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url.href)
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(920, 340)
  await page.mouse.down()
  await page.mouse.move(1380, 350, { steps: 8 })
  await page.mouse.up()
  assert.ok(await page.evaluate(() => !document.querySelector('.is-dragging, .pointer-lens.is-drawing')))
  for (const delay of [16, 50, 90]) {
    await page.evaluate(() => scrollTo({ top: 730, behavior: 'instant' }))
    await page.evaluate(() => {
      window.reverseAt = null
      function sample(e) {
        if (e.deltaY >= 0) return
        window.removeEventListener('wheel', sample, true)
        window.reverseAt = scrollY
      }
      window.addEventListener('wheel', sample, { capture: true, passive: true })
    })
    await page.mouse.wheel(0, 380)
    await page.waitForTimeout(delay)
    await page.mouse.wheel(0, -120)
    await page.waitForFunction(() => window.reverseAt !== null, null, { timeout: 2500 })
    const y = await page.evaluate(() => window.reverseAt)
    await page.waitForFunction(y => Math.abs(scrollY - (y - 120)) <= 1, y, { timeout: 1800 })
  }
  console.log('PASS drag release and wheel reversals')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
