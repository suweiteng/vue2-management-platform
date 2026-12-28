<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Wallet,
  ShoppingBag,
  Users,
  CheckCheck,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
} from 'lucide-vue-next'
import { useAdmin } from '../stores/admin'
import { categories, day, money, summarize } from '../domain'
import Chart from '../components/Chart.vue'
import Status from '../components/Status.vue'
const s = useAdmin(),
  range = ref(7)
const colors = ['#3867fa', '#16b49a', '#8962ea', '#f7a842']
const dates = computed(() =>
  Array.from({ length: range.value * 2 }, (_, i) => day(i - range.value * 2 + 1)),
)
const current = computed(() =>
  s.db.orders.filter((o) => o.date >= day(1 - range.value) && o.date <= day()),
)
const previous = computed(() =>
  s.db.orders.filter((o) => o.date >= dates.value[0] && o.date < day(1 - range.value)),
)
const daily = computed(() =>
  dates.value.map((d) => summarize(s.db.orders.filter((o) => o.date === d))),
)
const metrics = computed(() =>
  ['成交金额', '订单总数', '下单客户', '完成订单'].map((title, i) => {
    const n = summarize(current.value)[i],
      last = summarize(previous.value)[i]
    const vals = daily.value.slice(-range.value).map((row) => row[i]),
      max = Math.max(...vals),
      min = Math.min(...vals)
    return {
      title,
      icon: [Wallet, ShoppingBag, Users, CheckCheck][i],
      val: i ? n.toLocaleString() : money(n),
      diff: last ? Math.abs((100 * (n - last)) / last).toFixed(1) + '%' : '—',
      up: n >= last,
      points: vals
        .map((v, j) =>
          [(j * 96) / (vals.length - 1), 30 - (26 * (v - min)) / (max - min || 1)].join(','),
        )
        .join(' '),
    }
  }),
)
const split = computed(() =>
  categories.map((name, i) => ({
    name,
    value: current.value.filter((o) => o.category === name).length,
    itemStyle: { color: colors[i] },
  })),
)
const pie = computed(() => ({
  tooltip: { trigger: 'item' },
  series: [
    {
      type: 'pie',
      radius: ['72%', '93%'],
      label: { show: false },
      padAngle: 3,
      itemStyle: { borderRadius: 4 },
      data: split.value,
    },
  ],
}))
const line = computed(() => ({
  grid: { left: 52, top: 18, right: 24, bottom: 28 },
  tooltip: { trigger: 'axis', valueFormatter: (v: number) => money(v) },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: dates.value.slice(-range.value).map((d) => d.slice(5).replace('-', '/')),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: '#8a96a9', margin: 14 },
  },
  yAxis: {
    type: 'value',
    axisLabel: { color: '#8a96a9', formatter: (v: number) => (v >= 1000 ? v / 1000 + 'k' : v) },
    splitLine: { lineStyle: { type: 'dashed', color: s.dark ? '#364257' : '#e8ecf3' } },
  },
  series: ['本期', '上期'].map((name, i) => ({
    name,
    type: 'line',
    smooth: 0.32,
    showSymbol: false,
    symbol: 'circle',
    symbolSize: 8,
    color: i ? '#9eb5ff' : colors[0],
    lineStyle: { type: i ? 'dashed' : 'solid', width: i ? 2 : 3 },
    areaStyle: i
      ? undefined
      : {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#3867fa48' },
              { offset: 1, color: '#3867fa02' },
            ],
          },
        },
    data: (i ? daily.value.slice(0, range.value) : daily.value.slice(-range.value)).map(
      (r) => r[0],
    ),
  })),
}))
const pending = computed(() =>
  s.db.tasks.filter((t) => t.status !== '已完成').sort((a, b) => a.due.localeCompare(b.due)),
)
function done(id: string) {
  s.change(
    { tasks: s.db.tasks.map((t) => (t.id === id ? { ...t, status: '已完成' } : t)) },
    '完成任务 · ' + pending.value.find((t) => t.id === id)?.title,
  )
}
</script>
<template>
  <div class="title">
    <div>
      <h1>数据概览</h1>
      <p>
        <CalendarDays :size="15" />
        {{ day(1 - range) }} 至 {{ day() }}
      </p>
    </div>
    <div class="row">
      <el-segmented
        v-model="range"
        :options="[7, 14, 30].map((value) => ({ label: '近' + value + '天', value }))"
      />
      <el-button v-if="s.writable" type="primary" @click="$router.push('/orders?new=1')">
        <Plus />
        新建订单
      </el-button>
    </div>
  </div>
  <div class="metrics">
    <div
      class="card metric"
      v-for="(m, i) in metrics"
      :key="m.title"
      :style="{ '--tone': colors[i] }"
    >
      <div class="row">
        <b><component :is="m.icon" /></b>
        {{ m.title }}
      </div>
      <strong>{{ m.val }}</strong>
      <div class="compare">
        <span :class="m.up ? 'pos' : 'neg'">
          <ArrowUpRight v-if="m.up" />
          <ArrowDownRight v-else />
          {{ m.diff }}
        </span>
        较上期
      </div>
      <svg viewBox="0 0 96 38" class="spark" aria-hidden="true">
        <defs>
          <linearGradient :id="'g' + i" x1="0" x2="0" y1="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".2" />
            <stop offset="1" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
        </defs>
        <polygon :points="'0,38 ' + m.points + ' 96,38'" :fill="'url(#g' + i + ')'" />
        <polyline
          :points="m.points"
          stroke="currentColor"
          fill="none"
          stroke-linejoin="round"
          stroke-width="2"
        />
      </svg>
    </div>
  </div>
  <div class="panels">
    <div class="card">
      <div class="between">
        <h2>成交趋势</h2>
        <div class="row legend">
          <i />
          本期
          <i />
          上期
        </div>
      </div>
      <Chart :option="line" aria-label="每日已完成订单金额" />
    </div>
    <div class="card">
      <h2>订单分类</h2>
      <div class="donut">
        <div>
          <Chart :option="pie" />
          <div class="center">
            <strong>{{ current.length }}</strong>
            订单总数
          </div>
        </div>
        <section>
          <div class="row" v-for="(c, i) in split" :key="c.name">
            <i :style="{ background: colors[i] }" />
            {{ c.name }}
            <b>{{ ((c.value * 100) / (current.length || 1)).toFixed(1) }}%</b>
          </div>
        </section>
      </div>
    </div>
    <div class="card">
      <div class="between">
        <h2>最新订单</h2>
        <router-link to="/orders">
          全部订单
          <ArrowRight />
        </router-link>
      </div>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>订单号</th>
              <th>客户</th>
              <th>金额</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="o in [...s.db.orders].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)"
              :key="o.id"
            >
              <td>
                <router-link :to="{ path: '/orders', query: { q: o.id } }">{{ o.id }}</router-link>
              </td>
              <td>{{ o.customer }}</td>
              <td>{{ money(o.amount) }}</td>
              <td><Status :value="o.status" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <div class="between">
        <h2>
          待办任务
          <em>{{ pending.length }}</em>
        </h2>
        <router-link to="/tasks">
          查看看板
          <ArrowRight />
        </router-link>
      </div>
      <div class="todo" v-for="t in pending.slice(0, 5)" :key="t.id">
        <el-checkbox :disabled="!s.writable" :model-value="false" @change="done(t.id)">
          {{ t.title }}
        </el-checkbox>
        <small :class="{ neg: t.due < day() }">
          {{ t.due === day() ? '今天' : t.due.slice(5) }}
        </small>
      </div>
      <el-empty v-if="!pending.length" description="任务都已完成" />
    </div>
  </div>
</template>
