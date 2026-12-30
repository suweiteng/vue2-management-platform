import { expect, test } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const legacyAsset =
  /(?:^|[/\\])static[/\\]UE[/\\]|jquery-1\.10\.2(?:\.min)?\.js|ueditor\.(?:config|all|parse)(?:\.min)?\.js/i

test('生产包不携带 1.0 的 UEditor 和 jQuery 1.10.2 资源（#23）', () => {
  const files = readdirSync('dist', { recursive: true, encoding: 'utf8' })
  expect(files).toContain('index.html')
  const leftovers = files.filter((file) => {
    if (legacyAsset.test(file)) return true
    if (!/\.(?:html|m?js)$/i.test(file)) return false
    const source = readFileSync(join('dist', file), 'utf8')
    return legacyAsset.test(source) || /jQuery (?:JavaScript Library )?v1\.10\.2\b/i.test(source)
  })
  expect(leftovers).toEqual([])
})

test('禁止加载旧资源后，旧编辑器入口仍可编辑并预览正文', async ({ page }) => {
  const requested: string[] = []
  await page.route(legacyAsset, (route) => {
    requested.push(route.request().url())
    return route.abort()
  })
  await page.goto('/#/editor')
  await page.getByRole('button', { name: '新建文章' }).click()
  await page.locator('.tiptap').fill('迁移后的正文')
  await page.getByRole('button', { name: '预览', exact: true }).click()
  await expect(page.getByRole('dialog').locator('article')).toHaveText('迁移后的正文')
  expect(requested).toEqual([])
})
