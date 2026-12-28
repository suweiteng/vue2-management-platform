export const stages = ['待付款', '进行中', '已完成', '已取消'] as const
export const categories = ['软件订阅', '技术服务', '硬件设备', '其他'] as const
export const columns = ['待处理', '进行中', '已完成'] as const
export const roles = ['管理员', '运营', '访客'] as const
export type Role = (typeof roles)[number]
export type Order = {
  id: string
  customer: string
  product: string
  category: (typeof categories)[number]
  amount: number
  date: string
  status: (typeof stages)[number]
  note: string
}
export type Task = {
  id: string
  title: string
  status: (typeof columns)[number]
  owner: string
  due: string
  priority: '高' | '中' | '低'
}
export type Member = { id: string; name: string; role: Role; active: boolean }
export type Article = {
  id: string
  title: string
  body: string
  published: boolean
  updated: string
  author: string
}
export type Entry = { at: string; user: string; action: string }
export const kinds = ['文本', '多行文本', '数字', '日期', '单选', '多选', '开关'] as const
export type Field = {
  key: string
  label: string
  kind: (typeof kinds)[number]
  required: boolean
  options: string
}
export type Submission = { at: string; author: string; answers: Record<string, unknown> }
export type Database = {
  fields: Field[]
  submissions: Submission[]
  orders: Order[]
  tasks: Task[]
  members: Member[]
  articles: Article[]
  logs: Entry[]
}
export const permissions = {
  read: ['管理员', '运营', '访客'],
  write: ['管理员', '运营'],
  admin: ['管理员'],
} as const
export type Permission = keyof typeof permissions
export function can(role: Role | undefined, p: Permission) {
  return !!role && (permissions[p] as readonly Role[]).includes(role)
}
export function id() {
  if (crypto.randomUUID) return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
}
export const money = (n: number) => '¥' + n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
export function day(offset = 0, date = new Date()) {
  const d = new Date(date)
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const stamp = () => day() + ' ' + new Date().toTimeString().slice(0, 8)
export function validOrder(o: Order) {
  return (
    [o.id, o.customer, o.product].every(
      (v) => typeof v === 'string' && v.trim() && v.length <= 80,
    ) &&
    typeof o.note === 'string' &&
    o.note.length <= 500 &&
    categories.includes(o.category) &&
    stages.includes(o.status) &&
    Number.isFinite(o.amount) &&
    o.amount > 0 &&
    o.amount <= 99999999 &&
    Math.round(o.amount * 100) / 100 === o.amount &&
    /^\d{4}-\d{2}-\d{2}$/.test(o.date) &&
    day(0, new Date(o.date + 'T12:00:00')) === o.date
  )
}
export function mergeOrders(existing: Order[], rows: Order[]) {
  const seen = new Set(existing.map((o) => o.id))
  if (!rows.length || rows.length > 2000) throw Error('一次请导入 1 至 2000 条订单')
  rows.forEach((o, i) => {
    if (!validOrder(o)) throw Error('第 ' + (i + 1) + ' 条数据无效，请检查字段、日期和金额')
    if (seen.has(o.id)) throw Error('订单号重复：' + o.id)
    seen.add(o.id)
  })
  return [...rows, ...existing]
}
export function summarize(rows: Order[]) {
  const done = rows.filter((o) => o.status === '已完成')
  return [
    done.reduce((n, o) => n + Math.round(o.amount * 100), 0) / 100,
    rows.length,
    new Set(rows.map((o) => o.customer)).size,
    done.length,
  ]
}
export function seed(): Database {
  const clients = [
    '星河科技',
    '云帆设计',
    '青禾文化',
    '深蓝智能',
    '木棉工作室',
    '远山数字',
    '极光网络',
    '云桥教育',
    '飞鸟传媒',
    '光合空间',
    '晨曦科技',
    '知行信息',
    '松果软件',
    '北辰电子',
    '小满创意',
    '星野互联',
    '一舟咨询',
    '新锐数据',
  ]
  const products = [
    '团队协作专业版',
    '系统集成服务',
    '会议终端',
    '品牌设计',
    '企业云年度订阅',
    '数据迁移服务',
    '办公显示器',
    '培训课程',
  ]
  let state = 37
  const random = (n: number) => {
    state = (state * 16807) % 2147483647
    return Math.floor((state / 2147483647) * n)
  }
  const orders: Order[] = []
  for (let d = 0; d < 60; d++) {
    const count = 6 + random(10) + (d < 7 ? 3 : 0)
    for (let i = 0; i < count; i++) {
      const j = random(8),
        s = random(10)
      orders.push({
        id: 'SO' + day(-d).replaceAll('-', '').slice(2) + String(count - i).padStart(3, '0'),
        customer: clients[random(clients.length)],
        product: products[j],
        category: categories[j % 4],
        amount: (random(80) + 4) * 50,
        date: day(-d),
        status: s < 6 ? '已完成' : s === 6 ? '已取消' : s === 7 ? '待付款' : '进行中',
        note: '',
      })
    }
  }
  const members: Member[] = [
    { id: 'admin', name: '林夏', role: '管理员', active: true },
    { id: 'ops', name: '陈屿', role: '运营', active: true },
    { id: 'guest', name: '周宁', role: '访客', active: true },
  ]
  return {
    orders,
    members,
    fields: [
      { key: 'title', label: '需求名称', kind: '文本', required: true, options: '' },
      {
        key: 'type',
        label: '需求类型',
        kind: '单选',
        required: true,
        options: '功能建议,问题反馈,其他',
      },
      { key: 'due', label: '期望日期', kind: '日期', required: false, options: '' },
      { key: 'description', label: '补充说明', kind: '多行文本', required: false, options: '' },
    ],
    submissions: [],
    tasks: [
      '确认本周客户回访名单',
      '审核新版产品介绍',
      '跟进云帆设计续费',
      '整理月度运营数据',
      '更新帮助中心文档',
      '核对硬件采购清单',
      '发布团队协作指南',
    ].map((title, i) => ({
      id: id(),
      title,
      status: columns[Math.floor(i / 3)],
      owner: members[i % 2].name,
      due: day(i - 1),
      priority: i < 2 ? '高' : i < 5 ? '中' : '低',
    })),
    articles: [
      {
        id: id(),
        title: '欢迎使用云栈管理台',
        body: '<h2>从这里开始</h2><p>选中文字即可调整格式，也可以插入图片、链接和列表。</p><ul><li>保存草稿，稍后继续编辑</li><li>预览排版，确认后发布到本地内容库</li></ul>',
        published: true,
        updated: stamp(),
        author: '林夏',
      },
    ],
    logs: [],
  }
}
