import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'

test('访客可从设置页查看打包依赖的许可证及 ECharts 声明', async ({ page }) => {
  await page.goto('/#/login')
  await page.getByText('访客', { exact: true }).click()
  await expect(page.getByText('数据概览')).toBeVisible()
  await page.goto('/#/settings')
  const popup = page.waitForEvent('popup')
  await page.getByRole('link', { name: '第三方许可声明' }).click()
  const licenses = await (await popup).locator('body').innerText()
  for (const name of ['element-plus', 'echarts', 'zrender', 'prosemirror-model']) {
    expect(licenses).toContain('## ' + name + ' - ')
  }
  expect(licenses).toContain(readFileSync('node_modules/echarts/NOTICE', 'utf8').trim())
  expect(licenses).not.toContain('## @playwright/test - ')
})
