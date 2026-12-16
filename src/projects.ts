import type { MarkdownInstance } from 'astro'

export type Note = { label: string; text: string }
export type Project = {
  id: string
  title: string
  summary: string
  label: string
  tag: string
  date: string
  order: number
  tools: string[]
  results: Note[]
  observations: Note[]
  scope: string
  detailLabel: string
  demo: 'service' | 'ups' | 'steps' | 'none'
  href: string
  home: boolean
  resume: boolean
  print: boolean
  Content: MarkdownInstance<Record<string, unknown>>['Content']
}

function readProject(path: string, post: MarkdownInstance<Record<string, unknown>>): Project[] {
  const f = post.frontmatter
  if (f.published !== true) {
    if (f.published != null && f.published !== false) throw new Error(path + ' — published 需要填写 true 或 false')
    return []
  }
  const id = path.split('/').pop()!.replace(/\.md$/, '')
  function invalid(field: string): never {
    throw new Error(path + ' — 请检查 ' + field)
  }
  const str = (value: unknown, field: string): string => {
    if (value == null) return ''
    if (typeof value !== 'string' && typeof value !== 'number') invalid(field)
    return String(value).trim()
  }
  const notes = (field: string) => {
    const values = f[field] ?? []
    if (!Array.isArray(values)) invalid(field)
    return values.flatMap((entry, i) => {
      if (!entry || typeof entry !== 'object') invalid(field + '[' + i + ']')
      const label = str(entry.label, field)
      const text = str(entry.text, field)
      if (!label && !text) return []
      if (!label || !text) invalid(field + '[' + i + '] 的 label 和 text')
      return [{ label, text }]
    })
  }
  const flag = (key: string) => {
    if (f[key] != null && typeof f[key] !== 'boolean') invalid(key)
    return f[key] !== false
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ['resume', 'fonts', 'index', '404', 'con', 'aux', 'prn', 'nul'].includes(id)) invalid('文件名')
  const title = str(f.title, 'title')
  const summary = str(f.summary, 'summary')
  if (!title || !summary) invalid('title 和 summary')
  const date = str(f.date, 'date')
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)) invalid('date')
  const tools = f.tools ?? []
  if (!Array.isArray(tools)) invalid('tools')
  const order = Number(f.order ?? 100)
  if (!Number.isSafeInteger(order) || order < 0) invalid('order')
  const observations = notes('observations')
  const results = notes('results')
  const demo = f.demo || (observations.length > 1 ? 'steps' : 'none')
  if (demo !== 'service' && demo !== 'ups' && demo !== 'steps' && demo !== 'none') invalid('demo')
  if ((demo === 'service' || demo === 'ups') && id !== demo) invalid('demo 仅用于原有案例')
  if (demo === 'steps' && observations.length < 2) invalid('步骤演示至少需要两条 observations')
  const resume = flag('resume')
  const home = flag('home')
  const page = flag('page')
  if (!home && !resume && !page) invalid('home、resume、page 至少启用一个')
  return [{
    id, title, summary, date, order, demo, home, href: page ? '/' + id + '/' : '', Content: post.Content,
    label: str(f.label, 'label'), tag: str(f.tag, 'tag'), detailLabel: str(f.detailLabel, 'detailLabel'),
    scope: str(f.scope, 'scope'), tools: tools.map(item => str(item, 'tools')).filter(Boolean),
    results, observations, resume, print: flag('print') && resume,
  }]
}

// Only an explicit boolean opts a file into any public page.
const posts = import.meta.glob<MarkdownInstance<Record<string, unknown>>>('./posts/*.md', { eager: true })
export const projects = Object.entries(posts).flatMap(([path, post]) => readProject(path, post))
  .sort((a,b) => a.order - b.order || a.id.localeCompare(b.id, 'en'))
export const portfolio = projects.filter(p => p.home)
export const articles = projects.filter(p => p.href)
export const selected = projects.filter(p => p.resume)
export const printed = selected.filter(p => p.print)
export const number = (i: number) => String(i).padStart(2, '0')
