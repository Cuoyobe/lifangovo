import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const start = async (page: Page) => {
  await page.goto('/')
  await expect(page.locator('.space-viewport')).toHaveAttribute('data-loaded', 'true')
}
const create = async (page: Page, name = '星辰') => {
  await page.getByPlaceholder('输入你的名字或昵称').fill(name)
  await btn(page, '生成星球').click()
  await expect(page).toHaveURL(/#p=/)
  await expect(page.locator('.space-viewport')).toHaveAttribute('data-loaded', 'true')
}

test('loads the interactive studio first, without fetching an audio playlist', async ({ page }) => {
  const audio: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/audio/')) audio.push(r.url())
  })
  await start(page)
  await expect(page.getByRole('heading')).toHaveText('如果你是一颗星球')
  await btn(page, '生成星球').click()
  await expect(page.getByPlaceholder('输入你的名字或昵称')).toBeFocused()
  await btn(page, '切换到森屿星').click()
  await create(page)
  await expect(btn(page, '切换到森屿星')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.owner')).toContainText('星辰')
  expect(audio).toEqual([])
  await btn(page, '重新创造').click()
  await btn(page, '随机生成').click()
  await expect(page.locator('.owner')).not.toBeEmpty()
})

test('dragging changes the pixels even when automatic motion is disabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await start(page)
  const image = () =>
    page
      .locator('.space-viewport')
      .evaluate((c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.3).slice(-42000))
  const globe = btn(page, '放大星球')
  const box = (await globe.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  const prev = await image()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 95, y + 40, { steps: 5 })
  await page.mouse.up()
  await expect.poll(async () => (await image()) !== prev).toBe(true)
  await expect(globe).toBeVisible()
  await globe.click()
  await expect(btn(page, '缩小星球')).toBeVisible()
  await btn(page, '沉浸模式').click()
  await expect(page.getByRole('heading')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading')).toBeVisible()
})

test('a pair can be named, customized independently, collected and reopened', async ({ page }) => {
  await start(page)
  await btn(page, '双星相遇').click()
  await page.getByPlaceholder('你的名字', { exact: true }).fill('月亮')
  await page.getByPlaceholder('另一个名字').fill('海风')
  await page.locator('form').getByRole('button', { name: '双星相遇' }).click()
  await expect(page.locator('.owner')).toContainText('月亮 × 海风')
  await btn(page, '海风').click()
  await btn(page, '切换到潮汐星').click()
  await btn(page, '调整外观').click()
  await page.getByRole('switch').click()
  await page.getByRole('slider').fill('92')
  await btn(page, '0').click()
  await btn(page, '应用').click()
  await btn(page, '收藏星球').click()
  const url = page.url()
  await page.goto('/')
  await page.reload()
  await btn(page, '我的星系').click()
  await page.locator('.keepsake button').first().click()
  await expect(page).toHaveURL(url)
  await btn(page, '海风').click()
  await btn(page, '调整外观').click()
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByRole('slider')).toHaveValue('92')
  await expect(btn(page, '0')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '关闭').click()
  await btn(page, '取消收藏').click()
  await btn(page, '我的星系').click()
  await expect(page.getByText('这里还没有星球')).toBeVisible()
})

test('a recipient sees the original planet, with an optional user-opened letter', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  await start(page)
  await create(page, '阿羽 🪐')
  const heading = await page.locator('h1').innerText()
  const message = '我们相遇的日子 🪐 #1 & 2'
  await btn(page, '分享星球').click()
  await page.getByLabel('星际留言').fill(message)
  await btn(page, '复制分享链接').click()
  await expect(btn(page, '链接已复制')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(new URL(link).search).toBe('')
  expect(new URL(link).hash).toContain('note=')
  const receiver = await context.newPage()
  const urls: string[] = []
  receiver.on('request', (r) => urls.push(r.url()))
  await receiver.goto(link)
  await expect(receiver.locator('h1')).toHaveText(heading)
  await expect(receiver.getByText(message)).toHaveCount(0)
  await btn(receiver, '查收星际来信').click()
  await expect(receiver.getByText(message)).toBeVisible()
  expect(urls.some((s) => s.includes('note='))).toBe(false)
  await btn(receiver, '写一封回信').click()
  await expect(receiver.getByLabel('星际留言')).toHaveValue('')
  await receiver.close()
})

test('the wallpaper, avatar and named art card are real full-resolution PNGs', async ({ page }) => {
  test.setTimeout(45000)
  await start(page)
  await create(page)
  await btn(page, '保存壁纸').click()
  for (const [name, h] of [
    ['手机壁纸', 2880],
    ['头像', 1440],
    ['纪念星卡', 2160],
  ] as const) {
    await btn(page, name).click()
    const anchor = page.getByRole('link', { name: '下载' + name })
    await expect(anchor).toHaveAttribute('href', /^blob:/, { timeout: 15000 })
    const download = page.waitForEvent('download')
    await anchor.click()
    const file = await download
    const data = readFileSync(await file.path())
    expect(data.subarray(1, 4).toString()).toBe('PNG')
    expect(data.readUInt32BE(16)).toBe(1440)
    expect(data.readUInt32BE(20)).toBe(h)
    expect(data.byteLength).toBeGreaterThan(300000)
  }
})

test('music uses local blobs, plays the queue and never transmits a file', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET' || r.url().includes('/audio/')) sent.push(r.url())
  })
  await start(page)
  await page
    .locator('input[type=file]')
    .setInputFiles(['public/audio/rails.mp3', 'public/audio/surf.mp3'])
  await expect(btn(page, '暂停音乐')).toBeVisible()
  await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/)
  await expect
    .poll(() => page.locator('audio').evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(0.2)
  await btn(page, '下一首').click()
  await expect(page.locator('.track b')).toHaveText('surf')
  await btn(page, '暂停音乐').click()
  await expect(btn(page, '继续音乐')).toBeVisible()
  await btn(page, '移除音乐').click()
  await expect(page.getByRole('button', { name: /音乐律动/ })).toBeVisible()
  expect(sent).toEqual([])
})

test('storage denial, malformed URLs, and a failed map do not strand the visitor', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('denied')
      },
    }),
  )
  await page.route('**/cosmos/tide.webp', (route) => route.abort('failed'))
  await page.goto('/#p=broken')
  await expect(page.getByText('星球加载失败，点击重试')).toBeVisible()
  await page.unrouteAll()
  await page.getByText('星球加载失败，点击重试').click()
  await expect(page.locator('.space-viewport')).toHaveAttribute('data-loaded', 'true')
  await create(page)
  await btn(page, '收藏星球').click()
  await expect(page.getByRole('status')).toContainText('浏览器禁止存储')
  await btn(page, '分享星球').click()
  await expect(page.getByLabel('星球链接')).toHaveValue(/#p=/)
})

test('home, creation and customization remain usable on phone and desktop screens', async ({
  page,
}) => {
  test.setTimeout(50000)
  await start(page)
  for (const screen of ['home', 'pair']) {
    if (screen === 'pair') {
      await page.locator('nav').getByRole('button', { name: '双星相遇' }).click()
      await btn(page, '随机生成').click()
    }
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [430, 932],
      [667, 375],
      [740, 390],
      [768, 1024],
      [820, 1180],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height })
      const broken = await page.evaluate(() => {
        const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect()
        const errors = []
        for (const selector of [
          '.masthead',
          '.intro',
          '.globe-target',
          '.palette',
          '.forge,.findings',
          '.sound',
          '.world',
          '.about-btn',
          '.sun-button',
        ]) {
          const r = rect(selector)
          if (r.left < -1 || r.top < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1)
            errors.push(selector)
        }
        if (rect('.identity').right > rect('nav').left) errors.push('header')
        const targets = ['.sun-button', '.world', '.library-btn', '.globe-target']
        for (const s of targets) {
          const b = rect(s)
          if (!document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest(s))
            errors.push('blocked ' + s)
        }
        return errors
      })
      expect.soft(broken, screen + ' ' + width + '×' + height).toEqual([])
    }
  }
})
test('critical controls have an accessible name and sufficient contrast', async ({ page }) => {
  test.setTimeout(45000)
  await start(page)
  for (const step of ['home', '随机生成', '调整外观', '分享星球', '我的星系']) {
    if (step !== 'home') await btn(page, step).click()
    const a11y = await new AxeBuilder({ page }).analyze()
    const problems = a11y.violations
      .filter((v) => v.impact === 'critical' || v.impact === 'serious')
      .map((v) => [v.id, v.nodes.map((n) => n.target)])
    expect.soft(problems, step).toEqual([])
    if (step !== 'home' && step !== '随机生成') await page.keyboard.press('Escape')
  }
})
test('previous station URLs still open their radio and link back to creation', async ({ page }) => {
  await page.goto('/#train')
  await expect(page).toHaveURL(/radio\.html#train$/)
  await expect(page.locator('h1')).toHaveText('星河列车')
  await page.getByRole('button', { name: /关于立方电台与快捷键/ }).click()
  await page.getByText('去创造我的星球').click()
  await expect(btn(page, '生成星球')).toBeVisible()
})
