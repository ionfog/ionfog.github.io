import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
const template = new URL('../templates/', import.meta.url)
const out = new URL('../output/', import.meta.url)
const [html, script] = await Promise.all(['editor.htm', 'editor.js'].map(file => readFile(new URL(file, template), 'utf8')))
if (!html.includes('/* EDITOR_LOGIC */')) throw new Error('Missing editor script slot')
await mkdir(out, { recursive: true })
await writeFile(new URL('Ionfog-项目填写器.htm', out), html.replace('/* EDITOR_LOGIC */', () => script.replaceAll('</script', '<\\/script')), 'utf8')
await copyFile(new URL('project.md', template), new URL('Ionfog-空白项目.md', out))
console.log('已生成本地项目填写器和空白模板')
