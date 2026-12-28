<script setup lang="ts">
import { computed, ref } from 'vue'
import { money, summarize, day } from '../domain'
import { useAdmin } from '../stores/admin'
import { download, csv } from '../services/csv'
const s = useAdmin(),
  q = ref('')
const clients = computed(() => {
  const groups = new Map<string, typeof s.db.orders>()
  for (const o of s.db.orders) {
    if (!groups.has(o.customer)) groups.set(o.customer, [])
    groups.get(o.customer)!.push(o)
  }
  return Array.from(groups, ([name, orders]) => {
    const [amount, count, , done] = summarize(orders)
    return {
      name,
      amount,
      count,
      done,
      last: orders
        .map((o) => o.date)
        .sort()
        .at(-1)!,
    }
  })
    .filter((c) => c.name.toLowerCase().includes(q.value.toLowerCase()))
    .sort((a, b) => b.amount - a.amount)
})
function exportData() {
  download(
    '客户-' + day() + '.csv',
    csv([
      ['客户', '累计成交', '订单数', '完成数', '最近下单'],
      ...clients.value.map((c) => [c.name, c.amount, c.count, c.done, c.last]),
    ]),
  )
}
</script>
<template>
  <div class="title">
    <div>
      <h1>客户管理</h1>
      <p>按客户名称汇总订单，点击明细查看交易记录</p>
    </div>
    <el-button type="primary" @click="exportData">导出客户</el-button>
  </div>
  <div class="card">
    <div class="filters"><el-input v-model.trim="q" clearable placeholder="搜索客户名称" /></div>
    <el-table :data="clients">
      <el-table-column label="客户名称" prop="name" min-width="180" />
      <el-table-column label="累计成交" prop="amount" sortable min-width="140">
        <template #default="{ row }">{{ money(row.amount) }}</template>
      </el-table-column>
      <el-table-column prop="count" sortable label="订单数" min-width="110" />
      <el-table-column prop="done" sortable label="完成数" min-width="110" />
      <el-table-column label="最近下单" prop="last" min-width="145" sortable />
      <el-table-column label="操作" fixed="right" width="94">
        <template #default="{ row }">
          <router-link :to="{ path: '/orders', query: { customer: row.name } }">
            订单明细
          </router-link>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
