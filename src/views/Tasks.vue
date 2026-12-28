<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, CalendarDays } from 'lucide-vue-next'
import { columns, day, id, type Task } from '../domain'
import { useAdmin, confirmAction } from '../stores/admin'
import Status from '../components/Status.vue'
const s = useAdmin(),
  draft = ref<Task>(),
  owner = ref(''),
  drag = ref(''),
  hover = ref('')
const tasks = computed(() => s.db.tasks.filter((t) => !owner.value || t.owner === owner.value))
function add() {
  draft.value = {
    title: '',
    priority: '中',
    id: id(),
    due: day(),
    status: '待处理',
    owner: s.user!.name,
  }
}
function save(t: Task) {
  if (!t.title || !t.due || !t.owner) return ElMessage.warning('请填写任务、负责人和日期')
  const exists = s.db.tasks.some((x) => x.id === t.id)
  if (
    s.change(
      {
        tasks: exists
          ? s.db.tasks.map((x) => (x.id === t.id ? { ...t } : x))
          : [{ ...t }, ...s.db.tasks],
      },
      (exists ? '更新' : '新建') + '任务 · ' + t.title + ' · ' + t.status,
    )
  )
    draft.value = undefined
}
function drop(status: Task['status']) {
  const t = s.db.tasks.find((x) => x.id === drag.value)
  if (t && t.status !== status) save({ ...t, status })
  drag.value = hover.value = ''
}
async function remove() {
  const t = draft.value!
  if (
    (await confirmAction('确定删除任务“' + t.title + '”？')) &&
    s.change({ tasks: s.db.tasks.filter((x) => x.id !== t.id) }, '删除任务 · ' + t.title)
  )
    draft.value = undefined
}
</script>
<template>
  <div class="title">
    <div>
      <h1>任务看板</h1>
      <p>{{ s.writable ? '拖动卡片更新进度，或点击卡片编辑' : '当前为只读模式' }}</p>
    </div>
    <div class="row">
      <el-select style="width: 140px" clearable v-model="owner" placeholder="全部负责人">
        <el-option v-for="v in new Set(s.db.tasks.map((t) => t.owner))" :key="v" :value="v" />
      </el-select>
      <el-button type="primary" v-if="s.writable" @click="add">
        <Plus />
        新建任务
      </el-button>
    </div>
  </div>
  <div class="board">
    <section
      v-for="col in columns"
      :key="col"
      class="lane stack"
      :class="{ over: hover === col }"
      @dragover.prevent="drag && (hover = col)"
      @drop.prevent="drop(col)"
    >
      <h2>
        {{ col }}
        <em>{{ tasks.filter((t) => t.status === col).length }}</em>
      </h2>
      <button
        v-for="t in tasks.filter((t) => t.status === col)"
        :key="t.id"
        class="card task stack"
        :disabled="!s.writable"
        :draggable="s.writable"
        @dragstart="drag = t.id"
        @dragend="drag = hover = ''"
        @click="draft = { ...t }"
      >
        <div>
          <Status :value="t.priority" />
          优先级
        </div>
        <h3>{{ t.title }}</h3>
        <div class="row">
          <small :class="{ neg: t.due < day() && col !== '已完成' }">
            <CalendarDays />
            {{ t.due }}
          </small>
          <span class="grow" />
          <b class="avatar" :title="t.owner">{{ t.owner.slice(-2) }}</b>
        </div>
      </button>
      <small v-if="!tasks.some((t) => t.status === col)">暂无任务</small>
    </section>
  </div>
  <el-dialog :model-value="!!draft" @close="draft = undefined" title="任务详情" width="480px">
    <el-form v-if="draft" label-position="top">
      <el-form-item label="任务名称" required>
        <el-input v-model.trim="draft.title" maxlength="60" placeholder="输入任务名称" />
      </el-form-item>
      <div class="grid">
        <el-form-item label="负责人">
          <el-select v-model="draft.owner">
            <el-option
              v-for="m in s.db.members.filter((m) => m.active)"
              :value="m.name"
              :key="m.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="到期日期">
          <el-date-picker v-model="draft.due" :clearable="false" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="进度">
          <el-select v-model="draft.status">
            <el-option v-for="v in columns" :value="v" :key="v" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="draft.priority">
            <el-option v-for="v in ['高', '中', '低']" :value="v" :key="v" />
          </el-select>
        </el-form-item>
      </div>
    </el-form>
    <template #footer>
      <div class="row">
        <el-button
          v-if="s.db.tasks.some((t) => t.id === draft?.id)"
          type="danger"
          link
          @click="remove"
        >
          删除任务
        </el-button>
        <span class="grow" />
        <el-button @click="draft = undefined">取消</el-button>
        <el-button type="primary" @click="draft && save(draft)">保存任务</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<style scoped>
.lane {
  background: color-mix(in srgb, var(--muted) 7%, transparent);
  border-radius: 14px;
  padding: 16px;
  min-height: 240px;
}
.over {
  outline: 2px dashed var(--primary);
}
.task {
  text-align: left;
  font-size: 12px;
  color: var(--muted);
  overflow-wrap: anywhere;
  width: 100%;
}
.task:enabled:hover {
  border-color: var(--primary);
}
.task h3 {
  color: var(--ink);
}
.task:disabled {
  cursor: default;
}
</style>
