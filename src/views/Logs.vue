<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAdmin } from '../stores/admin'
import { csv, download } from '../services/csv'
const s = useAdmin(),
  q = ref('')
const rows = computed(() =>
  s.db.logs.filter((l) => [l.user, l.action, l.at].some((t) => t.includes(q.value))),
)
function exportData() {
  download(
    '操作日志.csv',
    csv([['时间', '操作人', '操作内容'], ...rows.value.map((l) => [l.at, l.user, l.action])]),
  )
}
</script>
<template>
  <div class="title">
    <div>
      <h1>操作日志</h1>
      <p>保留最近 300 条本地数据变更</p>
    </div>
    <el-button @click="exportData">导出日志</el-button>
  </div>
  <div class="card">
    <div class="filters">
      <el-input clearable v-model.trim="q" placeholder="搜索日期、姓名或操作内容" />
    </div>
    <el-table :data="rows">
      <el-table-column prop="at" label="时间" width="200" />
      <el-table-column prop="user" label="操作人" width="120" />
      <el-table-column prop="action" label="操作内容" min-width="240" />
    </el-table>
  </div>
</template>
