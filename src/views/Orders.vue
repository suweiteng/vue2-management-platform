<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Upload, Download, Search, Settings2 } from 'lucide-vue-next'
import { useLocalStorage } from '@vueuse/core'
import { categories, day, money, stages, validOrder, mergeOrders, type Order, id } from '../domain'
import { useAdmin, confirmAction } from '../stores/admin'
import { parseOrders, orderCsv, download } from '../services/csv'
import Status from '../components/Status.vue'
import { useMediaQuery } from '@vueuse/core'
const s = useAdmin(),
  route = useRoute(),
  router = useRouter(),
  phone = useMediaQuery('(max-width:700px)')
const q = ref(String(route.query.q || '')),
  state = ref(''),
  category = ref(''),
  period = ref<string[]>([]),
  customer = ref(String(route.query.customer || ''))
const page = ref(1),
  size = ref(10),
  sort = ref({ prop: 'date', order: 'descending' })
const columns = useLocalStorage('swt.columns', ['产品', '分类', '日期'])
const selected = ref<Order[]>([]),
  upload = ref<HTMLInputElement>(),
  draft = ref<Order>(),
  detail = ref<Order>(),
  batch = ref<Order['status']>()
const filtered = computed(() =>
  s.db.orders
    .filter(
      (o) =>
        (!customer.value || customer.value === o.customer) &&
        (!state.value || state.value === o.status) &&
        (!category.value || category.value === o.category) &&
        (!period.value?.length || (o.date >= period.value[0] && o.date <= period.value[1])) &&
        [o.id, o.customer, o.product].some((v) =>
          v.toLowerCase().includes(q.value.toLowerCase().trim()),
        ),
    )
    .sort(
      (a, b) =>
        (sort.value.prop === 'amount' ? a.amount - b.amount : a.date.localeCompare(b.date)) *
        (sort.value.order === 'ascending' ? 1 : -1),
    ),
)
const rows = computed(() =>
  filtered.value.slice((page.value - 1) * size.value, page.value * size.value),
)
watch([q, state, period, category, customer, size, sort], () => (page.value = 1))
function clear() {
  q.value = state.value = category.value = customer.value = ''
  period.value = []
}
function edit(o?: Order) {
  draft.value = o
    ? { ...o }
    : {
        id: 'SO' + day().replaceAll('-', '').slice(2) + id().slice(0, 6).toUpperCase(),
        customer: '',
        product: '',
        amount: 100,
        category: '软件订阅',
        date: day(),
        status: '待付款',
        note: '',
      }
}
onMounted(() => {
  if (route.query.new && s.writable) edit()
})
watch(draft, (value) => {
  if (!value && route.query.new) router.replace('/orders')
})
function save() {
  const o = draft.value!
  if (!validOrder(o)) return ElMessage.warning('请填写客户、产品、正数金额和有效日期')
  const exists = s.db.orders.some((r) => r.id === o.id)
  const orders = exists
    ? s.db.orders.map((r) => (r.id === o.id ? { ...o } : r))
    : [{ ...o }, ...s.db.orders]
  if (s.change({ orders }, (exists ? '编辑' : '新建') + '订单 · ' + o.id)) {
    draft.value = undefined
    ElMessage.success('订单已保存')
    if (!exists) {
      clear()
      page.value = 1
      sort.value = { prop: 'date', order: 'descending' }
    }
  }
}
async function remove(list: Order[]) {
  const ids = new Set(list.map((o) => o.id))
  if (await confirmAction('确定删除这 ' + ids.size + ' 笔订单？此操作无法撤回。')) {
    s.change(
      { orders: s.db.orders.filter((o) => !ids.has(o.id)) },
      '删除订单 · ' + Array.from(ids).join('、').slice(0, 100),
    )
  }
}
async function update() {
  const ids = new Set(selected.value.map((o) => o.id)),
    status = batch.value
  if (status && (await confirmAction('将 ' + ids.size + ' 笔订单更新为“' + status + '”？'))) {
    s.change(
      { orders: s.db.orders.map((o) => (ids.has(o.id) ? { ...o, status } : o)) },
      '批量更新 ' + ids.size + ' 笔订单为' + status,
    )
    batch.value = undefined
  }
}
async function load() {
  const file = upload.value?.files?.[0]
  if (!file) return
  upload.value!.value = ''
  try {
    if (file.size > 2000000) throw Error('文件不能超过 2MB')
    const list = parseOrders(await file.text())
    mergeOrders(s.db.orders, list)
    if (
      (await confirmAction('校验通过，导入 ' + list.length + ' 笔新订单？')) &&
      s.change({ orders: mergeOrders(s.db.orders, list) }, '导入订单 · ' + list.length + ' 笔')
    ) {
      clear()
      page.value = 1
      ElMessage.success('导入成功')
    }
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}
</script>
<template>
  <div class="title">
    <div>
      <h1>订单管理</h1>
      <p>共 {{ s.db.orders.length }} 笔订单 · 以已完成订单统计成交金额</p>
    </div>
    <div class="row">
      <input hidden type="file" accept=".csv" ref="upload" @change="load" />
      <el-tooltip
        v-if="s.writable"
        content="使用导出文件的表头，填写不重复的订单号，保存为 UTF-8 CSV"
      >
        <el-button @click="upload?.click()">
          <Upload />
          导入
        </el-button>
      </el-tooltip>
      <el-button
        @click="download('订单-' + day() + '.csv', orderCsv(selected.length ? selected : filtered))"
      >
        <Download />
        导出{{ selected.length ? '所选' : '结果' }}
      </el-button>
      <el-button type="primary" v-if="s.writable" @click="edit()">
        <Plus />
        新建订单
      </el-button>
    </div>
  </div>
  <div class="card">
    <div class="filters">
      <el-tag v-if="customer" closable @close="customer = ''">{{ customer }}</el-tag>
      <el-input v-model="q" clearable :prefix-icon="Search" placeholder="订单号、客户或产品" />
      <el-select v-model="state" clearable placeholder="订单状态">
        <el-option v-for="v in stages" :key="v" :value="v" />
      </el-select>
      <el-select v-model="category" clearable placeholder="全部分类">
        <el-option v-for="c in categories" :key="c" :value="c" />
      </el-select>
      <el-date-picker
        v-model="period"
        type="daterange"
        value-format="YYYY-MM-DD"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
      />
      <el-button @click="clear">重置</el-button>
      <el-popover trigger="click" title="显示列">
        <template #reference>
          <button class="icon" aria-label="显示列"><Settings2 /></button>
        </template>
        <el-checkbox-group v-model="columns">
          <el-checkbox v-for="c in ['产品', '分类', '日期']" :key="c" :value="c">
            {{ c }}
          </el-checkbox>
        </el-checkbox-group>
      </el-popover>
    </div>
    <div v-if="selected.length && s.writable" class="filters">
      已选 {{ selected.length }} 笔
      <el-select v-model="batch" placeholder="批量修改状态">
        <el-option v-for="v in stages" :key="v" :value="v" />
      </el-select>
      <el-button :disabled="!batch" @click="update">应用</el-button>
      <el-button type="danger" plain @click="remove(selected)">批量删除</el-button>
    </div>
    <div v-if="phone" class="stack">
      <el-empty v-if="!rows.length" description="暂无匹配订单" />
      <div v-for="o in rows" :key="o.id" class="mobile-order">
        <div class="between">
          <el-button link type="primary" @click="detail = o">{{ o.id }}</el-button>
          <Status :value="o.status" />
        </div>
        <h3>{{ o.customer }} · {{ money(o.amount) }}</h3>
        <p>{{ o.product }} · {{ o.category }}</p>
        <div class="row">
          <small>{{ o.date }}</small>
          <span class="grow" />
          <template v-if="s.writable">
            <el-button link type="primary" @click="edit(o)">编辑</el-button>
            <el-button link type="danger" @click="remove([o])">删除</el-button>
          </template>
        </div>
      </div>
    </div>
    <el-table
      v-else
      :data="rows"
      @selection-change="selected = $event"
      @sort-change="sort = { prop: $event.prop || 'date', order: $event.order || 'descending' }"
      stripe
    >
      <el-table-column type="selection" width="44" />
      <el-table-column label="订单号" min-width="156">
        <template #default="{ row }">
          <el-button link type="primary" @click="detail = row as Order">{{ row.id }}</el-button>
        </template>
      </el-table-column>
      <el-table-column prop="customer" label="客户" min-width="130" />
      <el-table-column
        v-if="columns.includes('产品')"
        prop="product"
        label="产品"
        min-width="150"
      />
      <el-table-column
        v-if="columns.includes('分类')"
        prop="category"
        label="分类"
        min-width="106"
      />
      <el-table-column prop="amount" label="金额" sortable="custom" min-width="112">
        <template #default="{ row }">{{ money(row.amount) }}</template>
      </el-table-column>
      <el-table-column
        v-if="columns.includes('日期')"
        prop="date"
        label="日期"
        sortable="custom"
        min-width="132"
      />
      <el-table-column label="状态" width="108">
        <template #default="{ row }"><Status :value="row.status" /></template>
      </el-table-column>
      <el-table-column v-if="s.writable" fixed="right" label="操作" width="110">
        <template #default="{ row }">
          <div class="row">
            <el-button link type="primary" @click="edit(row as Order)">编辑</el-button>
            <el-button link type="danger" @click="remove([row as Order])">删除</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-model:current-page="page"
      v-model:page-size="size"
      :total="filtered.length"
      :page-sizes="[10, 20, 50, 100]"
      :pager-count="5"
      :layout="phone ? 'prev,pager,next' : 'total,prev,pager,next,sizes'"
    />
  </div>
  <el-drawer :model-value="!!detail" @close="detail = undefined" title="订单详情" size="440px">
    <el-descriptions v-if="detail" :column="1" border>
      <el-descriptions-item
        v-for="(v, k) in {
          订单号: detail.id,
          客户: detail.customer,
          产品: detail.product,
          分类: detail.category,
          金额: money(detail.amount),
          日期: detail.date,
          状态: detail.status,
          备注: detail.note || '—',
        }"
        :key="k"
        :label="k"
      >
        {{ v }}
      </el-descriptions-item>
    </el-descriptions>
  </el-drawer>
  <el-dialog
    :model-value="!!draft"
    @close="draft = undefined"
    :title="s.db.orders.some((o) => o.id === draft?.id) ? '编辑订单' : '新建订单'"
    width="580px"
  >
    <el-form v-if="draft" label-position="top" @submit.prevent="save">
      <div class="grid">
        <el-form-item label="客户" required>
          <el-input v-model.trim="draft.customer" maxlength="80" placeholder="客户名称" />
        </el-form-item>
        <el-form-item label="产品" required>
          <el-input v-model.trim="draft.product" maxlength="80" placeholder="产品或服务名称" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="draft.category">
            <el-option v-for="c in categories" :value="c" :key="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="金额（元）" required>
          <el-input-number v-model="draft.amount" :min="0.01" :max="99999999" :precision="2" />
        </el-form-item>
        <el-form-item label="日期" required>
          <el-date-picker v-model="draft.date" :clearable="false" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="draft.status">
            <el-option v-for="v in stages" :key="v" :value="v" />
          </el-select>
        </el-form-item>
      </div>
      <el-form-item label="备注">
        <el-input v-model="draft.note" type="textarea" maxlength="500" show-word-limit />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="row" style="justify-content: end">
        <el-button @click="draft = undefined">取消</el-button>
        <el-button type="primary" @click="save">保存订单</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<style scoped>
.mobile-order {
  padding: 14px;
  background: var(--soft);
  border-radius: 10px;
  overflow-wrap: anywhere;
}
.mobile-order .row {
  margin-top: 10px;
}
.mobile-order .between {
  margin-bottom: 8px;
}
</style>
