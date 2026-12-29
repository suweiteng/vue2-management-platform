import { expect, test } from '@playwright/test'

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test.describe(`编辑器顶栏 #21 · ${viewport.width}px`, () => {
    const mobile = viewport.width === 390
    test.use({ viewport, hasTouch: mobile })

    test('滚动长文后仍能从顶栏打开搜索，返回时正文不丢失', async ({ page }) => {
      await page.goto('/#/editor')
      await page.getByRole('button', { name: '新建文章' }).click()
      const editor = page.locator('.tiptap')
      const text = '滚动至长文中间，检查顶栏是否可操作。'.repeat(300)
      await editor.fill(text)

      // 让正文实际经过吸顶栏所在位置，避免只测到页面初始布局。
      await editor.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      const search = page.locator('header').getByRole('button', { name: '全局搜索' })
      await expect(search).toBeInViewport()
      const box = await search.boundingBox()
      const body = await editor.boundingBox()
      if (!box || !body) throw new Error('未找到搜索按钮或正文区域')
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      expect(body.y).toBeLessThan(y)
      expect(body.y + body.height).toBeGreaterThan(y)
      expect(body.x).toBeLessThan(x)
      expect(body.x + body.width).toBeGreaterThan(x)

      // 按可见位置直接点击或触摸，避免自动滚动掩盖层级问题。
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      const dialog = page.getByRole('dialog', { name: '全局搜索' })
      await expect(dialog).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(editor).toHaveText(text)
    })
  })
}
