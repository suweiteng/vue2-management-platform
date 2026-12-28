<script setup lang="ts">
import { ref, computed, watchEffect, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMediaQuery, onKeyStroke } from '@vueuse/core'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import {
  PanelLeft,
  Search,
  Sun,
  Moon,
  ChevronDown,
  Bell,
  LogOut,
  ChevronsLeft,
} from 'lucide-vue-next'
import { pages } from './router'
import { useAdmin } from './stores/admin'
const s = useAdmin(),
  route = useRoute(),
  router = useRouter()
const mobile = useMediaQuery('(max-width: 900px)'),
  open = ref(false),
  search = ref(false),
  q = ref('')
const mini = computed(() => !mobile.value && s.collapsed)
const menu = computed(() => pages.filter((p) => s.allowed(p.permission || 'read')))
const pending = computed(() => s.db.tasks.filter((t) => t.status !== '已完成'))
const matches = computed(() =>
  [
    ...menu.value.map((p) => ({ label: p.title, path: p.path, type: '页面' })),
    ...s.db.orders.map((o) => ({
      label: o.id + ' · ' + o.customer + ' · ' + o.product,
      path: '/orders?q=' + encodeURIComponent(o.id),
      type: '订单',
    })),
    ...s.db.articles.map((a) => ({ label: a.title, path: '/articles?id=' + a.id, type: '文章' })),
  ]
    .filter((x) => x.label.toLowerCase().includes(q.value.trim().toLowerCase()))
    .slice(0, 12),
)
function go(path: string) {
  open.value = false
  search.value = false
  q.value = ''
  router.push(path)
}
function logout() {
  s.session = ''
  go('/login')
}
onKeyStroke(['k', 'K'], (e) => {
  if (s.user && (e.metaKey || e.ctrlKey)) {
    e.preventDefault()
    search.value = true
  }
})
onKeyStroke('Escape', () => (open.value = false))
watchEffect(() => {
  document.documentElement.classList.toggle('dark', s.dark)
  document.title = String(route.meta.title || '管理平台') + ' · ' + s.name
})
watch(
  () => s.user?.role,
  () => {
    if (!s.user) {
      search.value = false
      go('/login')
    } else if (route.meta.permission === 'admin' && !s.allowed('admin')) go('/403')
  },
)
</script>
<template>
  <el-config-provider :locale="zhCn" :size="s.compact ? 'small' : 'default'">
    <router-view v-if="route.path === '/login'" />
    <div v-else-if="s.user" class="frame" :class="{ mini, open }">
      <div v-if="mobile && open" class="shade" @click="open = false"></div>
      <aside>
        <router-link class="brand" to="/" @click="open = false">
          <img src="/logo.svg" alt="" />
          <b>{{ s.name }}</b>
        </router-link>
        <nav>
          <template v-for="(p, i) in menu" :key="p.path">
            <small v-if="menu[i - 1]?.group !== p.group">{{ p.group }}</small>
            <router-link :to="p.path" :title="p.title" @click="open = false">
              <component :is="p.icon" />
              <span>{{ p.title }}</span>
              <em v-if="p.path === '/tasks' && pending.length">{{ pending.length }}</em>
            </router-link>
          </template>
        </nav>
        <button class="sidefoot" @click="mobile ? (open = false) : (s.collapsed = !s.collapsed)">
          <ChevronsLeft />
          <span>收起菜单</span>
        </button>
      </aside>
      <section class="shell">
        <header>
          <button
            class="icon"
            aria-label="切换菜单"
            @click="mobile ? (open = !open) : (s.collapsed = !s.collapsed)"
          >
            <PanelLeft />
          </button>
          <span class="crumb">
            管理平台
            <i>/</i>
          </span>
          <strong>{{ route.meta.title }}</strong>
          <div class="grow"></div>
          <button class="search" aria-label="全局搜索" @click="search = true">
            <Search />
            <span>搜索页面、订单…</span>
            <kbd>⌘ K</kbd>
          </button>
          <button class="icon" aria-label="切换主题" @click="s.dark = !s.dark">
            <Sun v-if="s.dark" />
            <Moon v-else />
          </button>
          <el-popover width="290" trigger="click" placement="bottom-end">
            <template #reference>
              <button class="icon" aria-label="待办通知">
                <Bell />
                <i v-if="pending.length" class="dot" />
              </button>
            </template>
            <h3>待办任务 · {{ pending.length }}</h3>
            <button
              v-for="t in pending.slice(0, 6)"
              :key="t.id"
              class="result"
              @click="go('/tasks')"
            >
              {{ t.title }}
              <small>{{ t.due.slice(5) }}</small>
            </button>
            <el-empty v-if="!pending.length" description="暂无待办" />
          </el-popover>
          <el-dropdown trigger="click">
            <button class="profile">
              <b class="avatar">{{ s.user.name.slice(-2) }}</b>
              <span>{{ s.user.name }}</span>
              <ChevronDown />
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>{{ s.user.role }} · 本地演示</el-dropdown-item>
                <el-dropdown-item @click="go('/settings')">偏好设置</el-dropdown-item>
                <el-dropdown-item @click="go('/login')">切换账号</el-dropdown-item>
                <el-dropdown-item divided @click="logout">
                  <LogOut :size="15" />
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </header>
        <main><router-view :key="route.fullPath" /></main>
      </section>
      <el-dialog
        v-model="search"
        title="全局搜索"
        width="540px"
        @opened="($refs.searchBox as HTMLInputElement)?.focus()"
      >
        <input
          ref="searchBox"
          class="query"
          placeholder="输入页面名称、订单号、客户或文章标题"
          v-model="q"
          @keydown.enter="matches.length && go(matches[0].path)"
        />
        <button v-for="x in matches" :key="x.path" class="result" @click="go(x.path)">
          {{ x.label }}
          <small>{{ x.type }}</small>
        </button>
        <el-empty v-if="!matches.length" description="没有匹配结果" />
      </el-dialog>
    </div>
  </el-config-provider>
</template>
