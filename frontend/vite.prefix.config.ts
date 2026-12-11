import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 新班次的前缀部署构建：
// - base 固定为 /second-shift/，产物里的工作台与简报脚本全部引用前缀下的资源，
//   从前缀简报返回工作台时资源瀑布不会再请求站点根地址的脚本；
// - 产物输出到项目根的 second-shift/，主 vite 配置里的 secondShiftSitePlugin
//   会在 dev/preview 时把该目录完整挂载到 /second-shift；
// - `npm run build` 会先构建前缀，再构建根站点，并把 second-shift/ 同步进
//   dist/second-shift，任意静态服务器发布 dist 时同样具备双站点。
// 根站点仍由 vite.config.ts 的主配置以根基址运行，两个班次共用同一浏览器源，
// 交接台账（localStorage）因此可以跨根站与前缀站办理同一份交接。
export default defineConfig({
  base: '/second-shift/',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'second-shift',
    emptyOutDir: true,
    sourcemap: process.env.INTERNAL_DEBUG === '1' ? 'hidden' : false,
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        desk: fileURLToPath(new URL('./desk.html', import.meta.url)),
      },
    },
  },
  // 输出目录位于 public/ 内，关闭 public 拷贝，避免把自身递归拷入产物。
  publicDir: false,
})
