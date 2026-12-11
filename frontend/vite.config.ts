import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin, type ViteDevServer, type PreviewServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { join, normalize, extname } from 'node:path'

// 新班次部署前缀。根站点（原班次）仍由本配置以根基址提供；
// /second-shift/ 下是 vite.prefix.config.ts 产出的独立前缀构建。
const SHIFT_PREFIX = '/second-shift'

const MIME: Record<string, string> = {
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

function safeResolve(base: string, urlPath: string): string | null {
  const decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  const target = normalize(join(base, decoded))
  if (target !== base && !target.startsWith(base + '/')) return null
  return target
}

// 把前缀构建目录完整挂载到 /second-shift：
// - 真实文件（index.html、desk.html、assets/*）原样返回，不经过 Vite 转换，
//   因此前缀工作台的脚本请求全部是 /second-shift/assets/...，不会注入
//   /@vite/client，也不会回落到根地址的 /src/main.ts；
// - 目录与无扩展名的前端路由回退到前缀 index.html，保证刷新/深链仍在前缀内。
function mountPrefixSite(dir: string) {
  return (req: any, res: any, next: () => void) => {
    const rawUrl: string = req.url ?? '/'
    // connect 以 /second-shift 挂载时会剥掉前缀；未挂载路径下则保留完整路径。
    let pathname = rawUrl.split('?')[0].split('#')[0]
    if (pathname === SHIFT_PREFIX || pathname.startsWith(SHIFT_PREFIX + '/')) {
      pathname = pathname.slice(SHIFT_PREFIX.length) || '/'
    }
    const sendFile = (file: string) => {
      if (!existsSync(file) || !statSync(file).isFile()) {
        res.statusCode = 404
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end('Not found')
        return
      }
      res.statusCode = 200
      res.setHeader('Content-Type', MIME[extname(file).toLowerCase()] ?? 'application/octet-stream')
      if (extname(file).toLowerCase() === '.html') res.setHeader('Cache-Control', 'no-cache')
      createReadStream(file)
        .on('error', () => {
          if (!res.headersSent) {
            res.statusCode = 500
            res.end('Internal error')
          }
        })
        .pipe(res)
    }

    const candidate = safeResolve(dir, pathname)
    if (candidate && existsSync(candidate) && statSync(candidate).isFile()) {
      sendFile(candidate)
      return
    }
    // 目录请求 -> index.html；其余导航型请求 -> 前缀 SPA 回退。
    if (!extname(pathname)) {
      sendFile(join(dir, 'index.html'))
      return
    }
    next()
  }
}

function secondShiftSitePlugin(): Plugin {
  const sourceDir = fileURLToPath(new URL('./second-shift', import.meta.url))
  const distDir = fileURLToPath(new URL('./dist/second-shift', import.meta.url))
  return {
    name: 'second-shift-site',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(SHIFT_PREFIX, mountPrefixSite(sourceDir))
    },
    configurePreviewServer(server: PreviewServer) {
      server.middlewares.use(SHIFT_PREFIX, mountPrefixSite(distDir))
    },
  }
}

// 各页面从本地数据服务读取记录，入口位于 src/api/local-service.ts。
export default defineConfig({
  plugins: [vue(), secondShiftSitePlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    // 关掉自动打开页面：起服务时只打印地址，不拉起浏览器
    open: false,
    strictPort: false,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    outDir: 'dist',
    rollupOptions: { input: { app: 'index.html', desk: 'desk.html' } },
    sourcemap: process.env.INTERNAL_DEBUG === '1' ? 'hidden' : false,
  },
})
