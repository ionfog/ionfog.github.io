import { mkdir, copyFile, constants } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const id = process.argv[2] || ''
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9]|resume|fonts|404|index)$/.test(id)) {
  throw new Error('请使用小写英文、数字和连字符命名，如 npm run project -- log-review')
}
const dir = new URL('../drafts/', import.meta.url)
const dest = new URL(id + '.md', dir)
await mkdir(dir, { recursive: true })
try {
  await copyFile(new URL('../templates/project.md', import.meta.url), dest, constants.COPYFILE_EXCL)
} catch (e) {
  if (e.code !== 'EEXIST') throw e
  throw new Error('同名草稿已存在，保留原文件。')
}
console.log('已创建本地草稿', fileURLToPath(dest))
