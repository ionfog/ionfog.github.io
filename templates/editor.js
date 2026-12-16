'use strict'
const $ = id => document.getElementById(id)
const fields = ['title','summary','slug','tag','date','tools','scope','body','order','label']
const places = ['home','resume','print','page']
const displayNames = ['首页','简历','打印','案例页']
const descriptions = {
  simple: '适合简短记录。未填写的内容会自动省略。',
  results: '在摘要下展示可核实的成果。可填写数量、前后变化或交付物。',
  steps: '填写至少两个步骤，访客可以展开每个步骤查看过程。'
}
const key = 'ionfog.project.draft.v1'
let mode = 'simple', view = 'desktop', dirty = false, pending = null
const create = (name, value, css) => {
  const el = document.createElement(name)
  if (value !== undefined) el.textContent = value
  if (css) el.className = css
  return el
}
function status(message, error = false) {
  $('feedback').textContent = message
  $('feedback').classList.toggle('error', error)
  $('notice').textContent = message
  $('notice').classList.toggle('error', error)
}
function addRow(group, data = {}, focus = false) {
  const results = group === 'results'
  const item = create('div', undefined, 'row')
  const label = create('input')
  label.type = 'text'
  label.placeholder = results ? '指标或交付物名称' : '步骤名称'
  label.setAttribute('aria-label', label.placeholder)
  label.value = data.label || ''
  const value = create(results ? 'input' : 'textarea')
  value.placeholder = results ? '结果或实际变化' : '说明采取的行动或验证过程'
  value.setAttribute('aria-label', value.placeholder)
  value.className = 'full'
  value.value = data.text || ''
  const remove = create('button','×','remove')
  remove.type = 'button'
  remove.setAttribute('aria-label',results ? '删除这项成果' : '删除这个步骤')
  remove.addEventListener('click', () => {
    item.remove()
    changed()
    $(results ? 'add-result' : 'add-step').focus({preventScroll:true})
  })
  item.append(label,remove,value)
  $(group).append(item)
  if (focus) { changed(); label.focus() }
}
function rowValues(group) {
  return Array.from($(group).children, el => ({
    label: el.firstElementChild.value,
    text: el.lastElementChild.value
  }))
}
function collect() {
  const data = { version:1, mode }
  for (const field of fields) data[field] = $(field).value
  for (const name of places) data[name] = $(name).checked
  data.results = rowValues('results')
  data.observations = rowValues('observations')
  return data
}
function normalized(raw) {
  const obj = {}
  for (const k of fields) obj[k] = raw[k].trim()
  obj.slug = obj.slug || 'project-01'
  obj.order = Number(obj.order || 100)
  obj.tools = obj.tools.split(/[,，、\n]/).map(s => s.trim()).filter(Boolean)
  for (const name of places) obj[name] = raw[name]
  obj.print = obj.resume && obj.print
  for (const group of ['results','observations']) {
    obj[group] = raw[group].map(i => ({ label:i.label.trim(),text:i.text.trim() })).filter(i => i.text || i.label)
  }
  obj.demo = raw.mode === 'steps' ? 'steps' : 'none'
  obj.published = $('published').checked
  return obj
}
function problem(d) {
  if (!d.title || !d.summary) return '请先填写标题和摘要。'
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug) || /^(resume|index|fonts|404|service|ups|con|aux|prn|nul|com[1-9]|lpt[1-9])$/.test(d.slug)) return '请换一个文件名。使用小写英文、数字和连字符，避开原有项目及保留名称。'
  if (!Number.isSafeInteger(d.order) || d.order < 0 || !$('order').validity.valid) return '排序请填写非负整数。'
  if (d.date && (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || !Number.isFinite(Date.parse(d.date)) || new Date(d.date).toISOString().slice(0,10) !== d.date)) return '请填写有效日期。'
  if (!d.home && !d.resume && !d.page) return '请至少选择一个展示位置。'
  if (d.body && !d.page) return '案例正文需要独立案例页。请勾选该选项或先将正文留在草稿里。'
  if (d.results.some(v => !v.label || !v.text)) return '请补全每项成果的名称和结果，或删除未完成的行。'
  if (d.observations.some(v => !v.label || !v.text)) return '请补全每个步骤的名称和说明，或删除未完成的行。'
  if (d.demo === 'steps' && d.observations.length < 2) return '步骤演示至少需要两个完整步骤。'
  if (mode === 'results' && !d.results.length) return '请填写至少一项成果，或改用简洁卡片。'
  if (mode === 'steps' && !d.resume) return '步骤交互显示在简历中，请勾选「个人简历」或改用其他布局。'
  return ''
}
function markdown(d) {
  const lines = ['---']
  for (const k of ['published','title','summary','date','tag','label','order','home','resume','print','page','tools','demo','results','observations','scope']) {
    const value = d[k]
    if (value === '' || (Array.isArray(value) && !value.length)) continue
    if (['observations','results'].includes(k)) {
      lines.push(k + ':')
      for (const item of value) {
        lines.push('  - label: ' + JSON.stringify(item.label),'    text: ' + JSON.stringify(item.text))
      }
    } else lines.push(k + ': ' + JSON.stringify(value))
  }
  lines.push('---','')
  if (d.body) lines.push(d.body,'')
  return lines.join('\n')
}
function choose(next, initial = false) {
  mode = next
  for (const button of document.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
  $('mode-note').textContent = descriptions[mode]
  if (!initial) {
    if (mode === 'results' && !$('results').children.length) addRow('results')
    if (mode === 'steps') {
      while ($('observations').children.length < 2) addRow('observations')
    }
    changed()
  }
}
function draw() {
  const d = normalized(collect())
  $('print').disabled = !d.resume
  $('print').closest('label').title = d.resume ? '' : '打印内容仅包含已在简历展示的项目'
  $('filename').textContent = d.slug + '.md'
  $('locations').textContent = places.flatMap((name,i)=>d[name] ? [displayNames[i]] : []).join(' · ') || '尚未选择位置'
  $('visibility').textContent = d.published ? '准备导出可发布文件' : '本机草稿'
  const paper = $('paper')
  paper.replaceChildren()
  $('canvas').classList.toggle('phone', view === 'phone')
  if (view === 'source') {
    paper.append(create('pre',markdown(d),'code'))
    return
  }
  const card = create('div',undefined,'card')
  const title = create('h3',d.title || '项目标题',d.title ? '' : 'empty')
  const meta = create('div',undefined,'meta')
  meta.append(create('b','01'),create('span', d.label || d.tag || 'PROJECT'))
  if (d.date) meta.append(create('time',d.date.replaceAll('-','.')))
  card.append(meta,title,create('p',d.summary || '填写摘要后，这里将显示你的项目说明。','summary' + (d.summary ? '' : ' empty')))
  if (d.results.length || mode === 'results') {
    const dl = create('dl',undefined,'results')
    for (const r of d.results.length ? d.results : [{},{}]) {
      const entry = create('div')
      entry.append(create('dt',r.label || '成果名称'),create('dd',r.text || '—'))
      dl.append(entry)
    }
    card.append(dl)
  }
  if (d.tools.length) {
    const tags=create('div',undefined,'tags')
    for (const item of d.tools) tags.append(create('span',item))
    card.append(tags)
  }
  if (d.scope) card.append(create('p',d.scope,'abstract'))
  if (d.page) {
    const c = create('div','阅读公开案例','case')
    c.append(create('span','↗'))
    card.append(c)
  }
  paper.append(card)
  if (d.observations.length || mode === 'steps') {
    const steps = create('div',undefined,'step-box')
    steps.append(create('div',mode === 'steps' ? 'PROCESS　/　步骤演示' : '项目记录','meta'))
    const items = mode === 'steps' && d.observations.length < 2 ? [...d.observations,...Array.from({length:2 - d.observations.length},()=>({}))] : d.observations
    items.forEach((o,i) => {
      const row = create('details')
      if (mode === 'steps') row.name = 'preview-process'
      row.open = i === 0
      row.append(create('summary',String(i+1).padStart(2,'0')+'　'+(o.label || '步骤名称')),create('p',o.text || '步骤说明'))
      steps.append(row)
    })
    paper.append(steps)
  }
}
function cache() {
  try {
    localStorage.setItem(key,JSON.stringify(collect()))
    $('saved').textContent = '已保存到此浏览器'
  } catch {
    $('saved').textContent = '请下载草稿保存'
  }
}
function changed() {
  dirty = true
  status('')
  draw()
  cache()
}
function download(file, text, type) {
  const link = create('a')
  const href = URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}))
  link.href = href
  link.download = file
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(href), 15000)
}
function saveDraft() {
  const d = collect()
  const stem = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug) && !/^(con|aux|prn|nul|com[1-9]|lpt[1-9])$/.test(d.slug) ? d.slug : 'ionfog'
  download(stem + '.draft.json',JSON.stringify(d,null,2),'application/json')
  dirty = false
  status('已生成草稿，可通过「打开草稿」继续编辑。')
}
function exportProject() {
  const d = normalized(collect())
  const error = problem(d)
  if (error) {
    status(error,true)
    $('notice').scrollIntoView({block:'center',behavior:'instant'})
    return
  }
  download(d.slug+'.md',markdown(d),'text/markdown')
  status(d.published ? '已下载可发布文件。放入 src/posts/ 后重新构建即可。' : '已下载未发布文件。私人资料请保留在本机。')
}
function validate(d) {
  if (!d || d.version !== 1 || !Object.hasOwn(descriptions,d.mode) || typeof d.mode !== 'string') throw Error('不是有效的项目草稿。')
  if (!fields.every(k => typeof d[k] === 'string') || !places.every(k => typeof d[k] === 'boolean')) throw Error('草稿字段不完整。')
  for (const g of ['results','observations']) {
    if (!Array.isArray(d[g]) || !d[g].every(v => v && typeof v.label === 'string' && typeof v.text === 'string')) throw Error('草稿中的成果或步骤无效。')
  }
  return d
}
function loadDraft(d) {
  $('project').reset()
  for (const group of ['results','observations']) $(group).replaceChildren()
  if (d) {
    for (const field of fields) $(field).value = d[field]
    for (const place of places) $(place).checked = d[place]
    for (const group of ['results','observations']) for (const row of d[group]) addRow(group,row)
  }
  $('published').checked = false
  choose(d?.mode || 'simple',true)
  dirty = false
  status('')
  draw()
}
function replace(action) {
  if (!dirty) { action(); return }
  pending = action
  $('confirm').showModal()
}
function accept(save) {
  if (save) saveDraft()
  $('confirm').close()
  if (pending) pending()
  pending = null
}
$('cancel').onclick = () => { pending=null; $('confirm').close() }
$('keep').onclick = () => accept(true)
$('proceed').onclick = () => accept(false)
$('new').onclick = () => replace(() => {
  loadDraft(null)
  cache()
  $('title').focus()
})
$('open').onclick = () => $('file').click()
$('file').onchange = async () => {
  const file = $('file').files[0]
  if (!file) return
  try {
    const data = validate(JSON.parse((await file.text()).replace(/^\uFEFF/,'')))
    replace(() => { loadDraft(data); cache(); status('已打开草稿。导出前可重新确认公开范围。') })
  } catch { status('无法打开该文件。请选择填写器保存的 .draft.json 文件。',true) }
  $('file').value = ''
}
$('draft').onclick = $('save2').onclick = saveDraft
$('download').onclick = $('download2').onclick = exportProject
$('add-result').onclick = () => addRow('results',{},true)
$('add-step').onclick = () => addRow('observations',{},true)
$('project').addEventListener('input',changed)
$('project').addEventListener('submit',e=>e.preventDefault())
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>choose(b.dataset.mode))
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
  view=b.dataset.view
  document.querySelectorAll('[data-view]').forEach(a=>a.setAttribute('aria-pressed',String(b===a)))
  draw()
})
for(let i=0;i<36;i++){
  const line=document.createElementNS('http://www.w3.org/2000/svg','path')
  const y=i*18-80
  line.setAttribute('d','M -10 '+y+' C 215 '+(y+25)+' 398 '+(y-98+Math.sin(i*.22)*63)+' 730 '+(y+56))
  $('contours').append(line)
}
try {
  const draft=localStorage.getItem(key)
  loadDraft(draft ? validate(JSON.parse(draft)) : null)
  if (draft) { $('saved').textContent='已恢复本机草稿'; dirty = true }
} catch { loadDraft(null); $('saved').textContent='请下载草稿保存' }
