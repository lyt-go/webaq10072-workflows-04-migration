// 零依赖静态服务器：发布 `dist/` 下的双站点产物。
//   /                       -> 根站点工作台（原班次）
//   /desk.html             -> 根站点简报
//   /second-shift/         -> 前缀站点工作台（新班次）
//   /second-shift/desk.html -> 前缀站点简报
// 对无扩展名的前端路由（如 /second-shift/handover/desk）回退到对应前缀的
// index.html，保证直接刷新或打开深层交接地址也能恢复正确的工作台。
// 用法：node serve.mjs [dist目录] [端口]
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { join, normalize, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(process.argv[2] ?? join(here, 'dist'))
const port = Number(process.argv[3] ?? process.env.PORT ?? 5173)
const PREFIX = '/second-shift'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

function safeJoin(base, urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  const target = normalize(join(base, decoded))
  if (target !== base && !target.startsWith(base + '/')) return null
  return target
}

async function existsFile(path) {
  try {
    const info = await stat(path)
    return info.isFile()
  } catch {
    return false
  }
}

const server = createServer(async (req, res) => {
  try {
    const urlPath = req.url ?? '/'
    const isPrefix = urlPath === PREFIX || urlPath.startsWith(PREFIX + '/')
    let filePath = safeJoin(root, urlPath)

    if (filePath && (await existsFile(filePath))) {
      // 命中真实文件，直接返回。
    } else if (isPrefix) {
      // 前缀站点：目录或前端路由统一回退到前缀 index.html。
      const candidate = safeJoin(root, join(PREFIX, 'index.html'))
      if (candidate && await existsFile(candidate)) filePath = candidate
    } else {
      // 根站点：目录或前端路由回退到根 index.html。
      const candidate = safeJoin(root, 'index.html')
      if (candidate && await existsFile(candidate)) filePath = candidate
    }

    if (!filePath || !(await existsFile(filePath))) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not found')
      return
    }

    const ext = extname(filePath).toLowerCase()
    res.writeHead(200, {
      'Content-Type': MIME[ext] ?? 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    })
    res.end(await readFile(filePath))
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(`Server error: ${error instanceof Error ? error.message : String(error)}`)
  }
})

server.listen(port, '127.0.0.1', () => {
  console.log(`双站点静态服务已启动：`)
  console.log(`  根班次（原班）   http://127.0.0.1:${port}/`)
  console.log(`  新班次（前缀）   http://127.0.0.1:${port}${PREFIX}/`)
  console.log(`  静态目录         ${root}`)
})
