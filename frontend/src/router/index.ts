import { createRouter, createWebHistory } from 'vue-router'

import Overview from '@/views/Overview.vue'
import WorkbenchView from '@/views/WorkbenchView.vue'

// 根构建的 BASE_URL 为 '/'（原班次）；/second-shift/ 前缀构建的 BASE_URL
// 为 '/second-shift/'（新班次）。路由基址跟随构建前缀，保证前缀工作台内的
// 所有 RouterLink 与刷新都停留在该前缀下。
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'overview', component: Overview },
    { path: '/handover/materials', name: 'handover-materials', component: () => import('@/views/MaterialDesk.vue') },
    { path: '/handover/desk', name: 'handover-desk', component: () => import('@/views/HandoverDesk.vue') },
    { path: '/handover/published', name: 'handover-published', component: () => import('@/views/PublishedMaterial.vue') },
    { path: '/handover/audit', name: 'handover-audit', component: () => import('@/views/HandoverAudit.vue') },
    { path: '/handover/review', name: 'receipt-review', component: () => import('@/views/ReceiptReview.vue') },
    { path: '/:moduleKey', name: 'module', component: WorkbenchView, props: true },
  ],
})

export default router
