import { test, expect } from 'vitest'
import { seed, day, can, validOrder, mergeOrders, summarize } from '../src/domain'
import { orderCsv, parseOrders } from '../src/services/csv'
const { orders } = seed()
const row = orders[0]
test('生成的订单不重复且均可导入', () => {
  expect(mergeOrders([], orders)).toEqual(orders)
})
test('跨月日期使用本地日历', () => {
  expect(day(-1, new Date(2024, 2, 1))).toBe('2024-02-29')
})
test('无效日期和非法金额不可写入', () => {
  for (const date of ['2024-02-31', '2023-02-29', ''])
    expect(validOrder({ ...row, date })).toBe(false)
  for (const amount of [0, -1, NaN, Infinity, 0.001])
    expect(validOrder({ ...row, amount })).toBe(false)
})
test('重复订单整批拒绝', () => {
  const old = [row]
  expect(() => mergeOrders(old, [orders[1], row])).toThrow(/重复/)
  expect(old).toHaveLength(1)
  expect(() => mergeOrders([], [row, row])).toThrow(/重复/)
})
test('金额只汇总已完成订单，并按分计算', () => {
  expect(
    summarize([
      { ...row, status: '已完成', amount: 0.1 },
      { ...row, status: '已完成', amount: 0.2 },
      { ...row, status: '已取消' },
    ]),
  ).toEqual([0.3, 3, 1, 2])
})
test('CSV 保留中文、换行、引号和逗号', () => {
  const a = { ...row, note: '名称 "A",\n第二行' }
  expect(parseOrders(orderCsv([a]))).toEqual([a])
})
test('拒绝错误表头并转义公式', () => {
  expect(() => parseOrders('bad,header')).toThrow()
  expect(orderCsv([{ ...row, note: '=2+2' }])).toContain("'=2+2")
})
test('权限矩阵默认拒绝未知身份', () => {
  expect(can(undefined, 'read')).toBe(false)
  expect(can('访客', 'write')).toBe(false)
  expect(can('运营', 'write')).toBe(true)
  expect(can('运营', 'admin')).toBe(false)
  expect(can('管理员', 'admin')).toBe(true)
})
