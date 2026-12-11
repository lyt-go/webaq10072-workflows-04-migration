// 把前缀构建产物 second-shift/ 同步到 dist/second-shift/，
// 让根站点构建出的 dist 同时包含两套部署（根 + /second-shift/）。
import { rm, cp, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const frontendRoot = resolve(here, '..')
const source = resolve(frontendRoot, 'second-shift')
const target = resolve(frontendRoot, 'dist', 'second-shift')

try {
  await stat(source)
} catch {
  console.error(`[copy-prefix] 缺少前缀产物目录 ${source}，请先运行 npm run build:prefix`)
  process.exit(1)
}

await rm(target, { recursive: true, force: true })
await cp(source, target, { recursive: true })
console.log(`[copy-prefix] ${source} -> ${target}`)
