import Papa from 'papaparse'
import type { Order } from '../domain'
const headers = ['订单号', '客户', '产品', '分类', '金额', '日期', '状态', '备注']
export function csv(rows: (string | number)[][]) {
  return '\uFEFF' + Papa.unparse(rows, { escapeFormulae: true })
}
export function download(filename: string, content: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function orderCsv(orders: Order[]) {
  return csv([
    headers,
    ...orders.map((o) => [
      o.id,
      o.customer,
      o.product,
      o.category,
      o.amount,
      o.date,
      o.status,
      o.note,
    ]),
  ])
}
export function parseOrders(text: string) {
  const { data, errors } = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy', delimiter: ',' })
  if (errors.length || data.shift()?.join('|') !== headers.join('|'))
    throw Error('CSV 格式错误，请按导出文件的表头填写')
  return data.map((row, i) => {
    if (row.length !== 8) throw Error('第 ' + (i + 1) + ' 条数据列数不正确')
    const [id, customer, product, category, amount, date, status, note] = row.map((v) => v.trim())
    return { id, customer, product, category, amount: Number(amount), date, status, note } as Order
  })
}
