<script setup lang="ts">
import { ref, computed, watch, defineAsyncComponent, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus } from 'lucide-vue-next'
import { id, stamp, type Article } from '../domain'
import { clean } from '../services/html'
import { useAdmin, confirmAction } from '../stores/admin'
import Status from '../components/Status.vue'
const RichEditor = defineAsyncComponent(() => import('../components/RichEditor.vue'))
const s = useAdmin(),
  route = useRoute(),
  q = ref(''),
  filter = ref(''),
  draft = ref<Article>(),
  preview = ref<Article>()
const key = 'swt.draft.' + s.user!.id
const cached = ref<Article | undefined>(
  JSON.parse(localStorage.getItem(key) || 'null') || undefined,
)
const rows = computed(() =>
  s.db.articles.filter(
    (a) =>
      a.title.includes(q.value) &&
      (!filter.value || filter.value === (a.published ? '已发布' : '草稿')),
  ),
)
onMounted(() => {
  preview.value = s.db.articles.find((a) => a.id === route.query.id)
})
watch(
  draft,
  (a) => {
    if (!a) return
    try {
      localStorage.setItem(key, JSON.stringify(a))
      cached.value = { ...a }
    } catch {
      ElMessage.error('暂存失败，存储空间不足')
    }
  },
  { deep: true },
)
async function edit(a?: Article) {
  if (
    cached.value &&
    a !== cached.value &&
    !(await confirmAction('继续将覆盖自动暂存的编辑内容，确定继续？'))
  )
    return
  draft.value = a
    ? { ...a }
    : { id: id(), title: '', body: '', published: false, author: s.user!.name, updated: stamp() }
}
function clear() {
  localStorage.removeItem(key)
  cached.value = undefined
  draft.value = undefined
}
function save(published: boolean) {
  const a = { ...draft.value!, published, updated: stamp() }
  a.body = clean(a.body)
  if (!a.title.trim() || (!a.body.replace(/<[^>]+>/g, '').trim() && !a.body.includes('<img')))
    return ElMessage.warning('请填写标题和正文')
  const action = published ? '发布文章' : '保存草稿'
  if (
    s.change(
      { articles: [a, ...s.db.articles.filter((x) => x.id !== a.id)] },
      action + ' · ' + a.title,
    )
  ) {
    clear()
    ElMessage.success(published ? '已发布到本地内容库' : '已保存草稿')
  }
}
async function remove(a: Article) {
  if (
    (await confirmAction('删除“' + a.title + '”？')) &&
    s.change({ articles: s.db.articles.filter((x) => x.id !== a.id) }, '删除文章 · ' + a.title) &&
    cached.value?.id === a.id
  )
    clear()
}
</script>
<template>
  <template v-if="draft && s.writable">
    <div class="title">
      <h1>编辑文章</h1>
      <div class="row">
        <el-button @click="draft = undefined">返回列表</el-button>
        <el-button @click="preview = draft">预览</el-button>
        <el-button @click="save(false)">保存草稿</el-button>
        <el-button type="primary" @click="save(true)">发布到本地</el-button>
      </div>
    </div>
    <div class="card stack">
      <el-input
        size="large"
        placeholder="文章标题"
        maxlength="100"
        show-word-limit
        v-model="draft.title"
      />
      <RichEditor v-model="draft.body" />
      <small>内容自动暂存在当前浏览器。已发布的文章保存为草稿后会撤下。</small>
    </div>
  </template>
  <template v-else>
    <div class="title">
      <div>
        <h1>内容管理</h1>
        <p>草稿和已发布文章仅保存在本地浏览器</p>
      </div>
      <el-button type="primary" v-if="s.writable" @click="edit()">
        <Plus />
        新建文章
      </el-button>
    </div>
    <div class="card">
      <div class="filters" v-if="cached && s.writable">
        上次编辑：{{ cached.title || '无标题' }}
        <el-button type="primary" link @click="edit(cached)">继续编辑</el-button>
        <el-button link @click="clear">清除暂存</el-button>
      </div>
      <div class="filters">
        <el-input placeholder="搜索文章标题" v-model="q" clearable />
        <el-select v-model="filter" placeholder="全部状态" clearable>
          <el-option value="已发布" />
          <el-option value="草稿" />
        </el-select>
      </div>
      <el-table :data="rows">
        <el-table-column label="标题" min-width="210">
          <template #default="{ row }">
            <el-button type="primary" link @click="preview = row as Article">
              {{ row.title }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column prop="author" label="作者" width="110" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <Status :value="row.published ? '已发布' : '草稿'" />
          </template>
        </el-table-column>
        <el-table-column label="更新时间" prop="updated" min-width="190" />
        <el-table-column v-if="s.writable" label="操作" width="115" fixed="right">
          <template #default="{ row }">
            <div class="row">
              <el-button type="primary" link @click="edit(row as Article)">编辑</el-button>
              <el-button type="danger" link @click="remove(row as Article)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </template>
  <el-dialog
    :model-value="!!preview"
    @close="preview = undefined"
    width="760px"
    :title="preview?.title || '预览'"
  >
    <article class="prose" v-html="clean(preview?.body || '')" />
  </el-dialog>
</template>
