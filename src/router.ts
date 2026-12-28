import { createRouter, createWebHashHistory } from 'vue-router'
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  KanbanSquare,
  FileText,
  ShieldCheck,
  History,
  Settings,
  ClipboardList,
} from 'lucide-vue-next'
import { useAdmin } from './stores/admin'
import type { Permission } from './domain'
export const pages = [
  {
    path: '/',
    title: '工作台',
    group: '概览',
    icon: LayoutDashboard,
    component: () => import('./views/Dashboard.vue'),
  },
  {
    path: '/orders',
    title: '订单管理',
    group: '业务管理',
    icon: ShoppingBag,
    component: () => import('./views/Orders.vue'),
  },
  {
    path: '/customers',
    title: '客户管理',
    group: '业务管理',
    icon: Users,
    component: () => import('./views/Customers.vue'),
  },
  {
    path: '/tasks',
    title: '任务看板',
    group: '业务管理',
    icon: KanbanSquare,
    component: () => import('./views/Tasks.vue'),
  },
  {
    path: '/articles',
    title: '内容管理',
    group: '内容与工具',
    icon: FileText,
    component: () => import('./views/Articles.vue'),
  },
  {
    path: '/forms',
    title: '表单设计',
    group: '内容与工具',
    icon: ClipboardList,
    component: () => import('./views/Forms.vue'),
  },
  {
    path: '/members',
    title: '成员与权限',
    group: '系统管理',
    icon: ShieldCheck,
    permission: 'admin',
    component: () => import('./views/Members.vue'),
  },
  {
    path: '/logs',
    title: '操作日志',
    group: '系统管理',
    icon: History,
    permission: 'admin',
    component: () => import('./views/Logs.vue'),
  },
  {
    path: '/settings',
    title: '偏好设置',
    group: '系统管理',
    icon: Settings,
    component: () => import('./views/Settings.vue'),
  },
] satisfies Array<{
  path: string
  title: string
  group: string
  icon: typeof Users
  permission?: Permission
  component: () => Promise<unknown>
}>
export const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    ...pages.map((p) => ({
      path: p.path,
      component: p.component,
      meta: { title: p.title, permission: p.permission },
    })),
    { path: '/index', redirect: '/' },
    { path: '/editor', redirect: '/articles' },
    { path: '/table', redirect: '/orders' },
    { path: '/form', redirect: '/forms' },
    { path: '/login', component: () => import('./views/Login.vue'), meta: { title: '演示登录' } },
    {
      path: '/:pathMatch(.*)*',
      component: () => import('./views/Error.vue'),
      meta: { title: '页面不存在' },
    },
  ],
})
router.beforeEach((to) => {
  const s = useAdmin()
  if (to.path === '/login') return true
  if (!s.user) return '/login'
  if (!s.allowed((to.meta.permission as Permission) || 'read')) return '/403'
  return true
})
