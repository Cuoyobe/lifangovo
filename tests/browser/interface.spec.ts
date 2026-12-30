import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('social previews follow the deployment domain and use the bundled image', async ({ page }) => {
  await page.goto('/')
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const origin = domain ? `https://${domain}` : ''
  const url = page.locator('meta[property="og:url"]')
  if (origin) await expect(url).toHaveAttribute('content', `${origin}/`)
  else await expect(url).toHaveCount(0)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    `${origin}/share.jpg`,
  )
  const image = await page.request.get('/share.jpg')
  expect(image.ok()).toBe(true)
  expect(image.headers()['content-type']).toBe('image/jpeg')
})

test('clipboard link excludes private note and card downloads as PNG', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  await page.goto('/radio.html#snow')
  await page.getByRole('button', { name: '分享明信片' }).click()
  await page.getByRole('textbox').fill('冬日散步')
  await page.getByRole('button', { name: '复制频道链接' }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(page.url())
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '保存明信片' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('LIFANG-snow.png')
  expect(await file.failure()).toBeNull()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('keyboard, deep links, motion settings and immersive mode work', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/radio.html#rain')
  await expect(page.locator('h1')).toHaveText('霓虹夜雨')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('h1')).toHaveText('云上旷野')
  await page.keyboard.press('h')
  await expect(page.getByRole('button', { name: '退出沉浸模式' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('button', { name: '关于立方电台与快捷键' }).click()
  await expect(page.getByRole('switch')).toBeDisabled()
})

test('storage denial does not prevent playback', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('restricted')
      },
    }),
  )
  await page.goto('/radio.html')
  await page.getByRole('button', { name: '收藏频道' }).click()
  await expect(page.getByRole('button', { name: '取消收藏' })).toBeVisible()
  await page.getByRole('button', { name: '播放', exact: true }).click()
  await expect(page.getByRole('button', { name: '暂停', exact: true })).toBeVisible()
})

test('the page and dialogs do not have serious accessibility violations', async ({ page }) => {
  await page.goto('/radio.html')
  for (const action of [
    null,
    '频道列表',
    '专注计时',
    '氛围混音',
    '分享明信片',
    '关于立方电台与快捷键',
  ]) {
    if (action) await page.getByRole('button', { name: action }).click()
    const result = await new AxeBuilder({ page }).analyze()
    const issues = result.violations.filter((v) => ['critical', 'serious'].includes(v.impact || ''))
    expect
      .soft(
        issues.map((v) => [v.id, ...v.nodes.map((n) => n.target)]),
        String(action),
      )
      .toEqual([])
    if (action) await page.keyboard.press('Escape')
  }
})

test('player and duration fit narrow and wide screens', async ({ page }) => {
  await page.goto('/radio.html#train')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [320, 568],
    [320, 320],
    [375, 667],
    [390, 844],
    [430, 932],
    [667, 375],
    [667, 580],
    [740, 690],
    [768, 1024],
    [800, 768],
    [820, 1180],
    [1024, 600],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const problems = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
      const issues: string[] = []
      for (const selector of [
        '.timeline time:last-child',
        '.transport',
        '.settings',
        '.topbar',
        '.scrubber',
        '.feature',
        '.player',
        '.scenes',
      ]) {
        const box = rect(selector)
        if (
          box.left < -1 ||
          box.right > innerWidth + 1 ||
          box.top < -1 ||
          box.bottom > innerHeight + 1
        )
          issues.push(selector)
      }
      const stations = rect('.scenes')
      if (stations.height && rect('.transport').bottom > stations.top) issues.push('scene overlap')
      if (stations.bottom > rect('.player').top) issues.push('footer overlap')
      if (
        rect('.timeline').left < rect('.details').right &&
        rect('.timeline').bottom > rect('.details').top
      )
        issues.push('track overlap')
      return issues
    })
    expect.soft(problems, width + 'x' + height).toEqual([])
  }
})
