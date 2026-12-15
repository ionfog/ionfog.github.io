import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = resolve(root, 'dist')
const out = resolve(root, 'output')
const mime = { '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' }

async function assetData(uri) {
  const name = decodeURIComponent(uri).split('?')[0]
  const file = resolve(dist, '.' + name)
  if (!file.startsWith(dist + sep)) throw new Error('Asset path outside dist')
  const bytes = await readFile(file)
  return 'data:' + (mime[extname(file)] ?? 'application/octet-stream') + ';base64,' + bytes.toString('base64')
}

let html = await readFile(resolve(dist, 'resume/index.html'), 'utf8')
const cssLinks = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)]
for (const [tag] of cssLinks) {
  const href = /href="([^"]+)"/.exec(tag)?.[1]
  if (!href) continue
  let css = await readFile(resolve(dist, '.' + href), 'utf8')
  for (const match of [...css.matchAll(/url\((["']?)(\/[^)"']+)\1\)/g)]) {
    css = css.replace(match[0], 'url("' + await assetData(match[2]) + '")')
  }
  html = html.replace(tag, '<style>' + css + '</style>')
}
for (const match of [...html.matchAll(/<script\b([^>]*?)src="([^"]+)"([^>]*)><\/script>/g)]) {
  const js = await readFile(resolve(dist, '.' + match[2]), 'utf8')
  html = html.replace(match[0], '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script>')
}
html = html.replace(/<link\b[^>]*rel="preload"[^>]*>/g, '')
for (const match of [...html.matchAll(/<link\b[^>]*rel="icon"[^>]*>/g)]) {
  const href = /href="([^"]+)"/.exec(match[0])?.[1]
  if (href) html = html.replace(match[0], match[0].replace(href, await assetData(href)))
}

html = html.replace(/href="(\/[^"]*)"/g, (_, uri) => 'href="https://ionfog.github.io' + uri + '"')
const fontLicenses = []
for (const filename of ['OFL-NotoSansSC.txt', 'OFL-NotoSerifSC.txt', 'OFL-Manrope.txt']) {
  fontLicenses.push(filename + '\n' + await readFile(resolve(dist, 'fonts', filename), 'utf8'))
}
fontLicenses.push('Lucide icons / ISC License\n' + await readFile(resolve(root, 'node_modules/@lucide/astro/LICENSE'), 'utf8'))
html = html.replace('</html>', '\n<!-- Font and icon licenses\n' + fontLicenses.join('\n\n').replaceAll('--', ' - ') + '\n-->\n</html>')
await mkdir(out, { recursive: true })
const filename = resolve(out, '剡尧-Ionfog-个人简历.htm')
await writeFile(filename, html, 'utf8')
console.log('Standalone HTML saved to ' + filename)
console.log('Size ' + Buffer.byteLength(html) + ' bytes')
