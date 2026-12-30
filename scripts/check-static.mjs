import assert from 'node:assert/strict'
import { readFile, access, readdir } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const cases = []
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name === 'resume') continue
  if ((await readdir(resolve(root, entry.name))).includes('index.html')) cases.push('/' + entry.name + '/')
}
const networkToolboxLinks = new Set([
  'https://github.com/ionfog/network-toolbox',
  'https://github.com/ionfog/network-toolbox/blob/main/examples/report.md',
  'https://github.com/ionfog/network-toolbox/blob/main/README_CN.md',
])
const pages = ['/', '/resume/', ...cases]
let checks = 0
function verify(test, label) { assert.ok(test, label); checks++; console.log('PASS ' + label) }
for (const route of pages) {
  const html = await readFile(resolve(root, '.' + route, 'index.html'), 'utf8')
  verify(html.startsWith('<!DOCTYPE html>') || html.startsWith('<!doctype html>'), route + ' HTML')
  verify(!/[\u0000\uFFFD]/.test(html) && html.includes('</html>'), route + ' complete UTF-8 HTML')
  verify(/<html[^>]*lang="zh-CN"/.test(html), route + ' language')
  const externalLinks = [...html.matchAll(/\bhref="(https?:\/\/[^"]+)"/g)].map(match => new URL(match[1]))
  verify(externalLinks.every(url =>
    url.origin === 'https://ionfog.github.io' ||
    url.href === 'https://github.com/ionfog' ||
    (route === '/network-toolbox/' && networkToolboxLinks.has(url.href))
  ), route + ' public links only')
  verify(html.includes('id="global-field"'), route + ' full viewport effects')
  verify(!/data-motion-toggle|id="motion"|动效开关|关闭动效|开启动效/.test(html), route + ' no manual motion toggle')
  verify(!html.includes('[object Object]') && !/\b(?:href|src|id)="undefined"/.test(html), route + ' valid output')
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
  verify(new Set(ids).size === ids.length, route + ' unique IDs')
  for (const [, href] of html.matchAll(/\bhref="([^"]+)"/g)) {
    if (href.startsWith('#') && href.length > 1) verify(ids.includes(href.slice(1)), route + ' fragment ' + href)
    if (href.startsWith('/') && !href.startsWith('//')) {
      const [name, fragment] = href.split('#')
      const file = resolve(root, '.' + name, name.endsWith('/') ? 'index.html' : '')
      assert.ok(file.startsWith(root.endsWith(sep) ? root : root + sep))
      await access(file)
      if (fragment) {
        const target = await readFile(file, 'utf8')
        verify(target.includes('id="' + fragment + '"'), route + ' target ' + href)
      } else checks++
    }
  }
  for (const [, src] of html.matchAll(/\bsrc="([^"]+)"/g)) {
    if (src.startsWith('/') && !src.startsWith('//')) { await access(resolve(root, '.' + src)); checks++ }
  }
}
const home = await readFile(resolve(root, 'index.html'), 'utf8')
verify((home.match(/href="\/resume\/"/g) ?? []).length >= 2, 'homepage résumé links')
const resume = await readFile(resolve(root, 'resume/index.html'), 'utf8')
verify(/<h1\b[^>]*id="name-heading"[^>]*>剡尧<\/h1>/.test(resume), 'confirmed real name')
verify(resume.includes('yanyao'), 'confirmed pinyin')
const targets = [...resume.matchAll(/class="skill-card [^"]*" href="#([^"]+)"/g)]
verify(targets.every(([,id]) => resume.includes('id="' + id + '"')), 'no orphan skill anchors')
for (const route of cases) {
  const html = await readFile(resolve(root, '.' + route, 'index.html'), 'utf8')
  verify(html.includes('class="case-article') && html.includes('class="article-body"'), 'case content ' + route)
}
if (resume.includes('data-demo="service"')) verify(resume.includes('非现场实测值') && resume.includes('data-play'), 'drill scope and playback')
if (resume.includes('data-demo="ups"')) verify(resume.includes('不执行关机') && resume.includes('type="range"'), 'offline scope and timeline')
verify(!/待本人补充|待补充|发证机构|证书与语言|Lorem ipsum|TODO/.test(resume), 'no unfinished sections or placeholders')
const cssFiles = (await readdir(resolve(root, '_astro'))).filter(name => name.endsWith('.css'))
const css = (await Promise.all(cssFiles.map(name => readFile(resolve(root, '_astro', name), 'utf8')))).join('\n')
verify(css.includes('@media print') && css.includes('@page'), 'print stylesheet')
verify(css.includes('prefers-reduced-motion'), 'reduced-motion support')
console.log(checks + ' checks passed.')
