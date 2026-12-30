import { test, expect, type Page } from '@playwright/test'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

test('HTML audio fallback plays ambient loops and pauses them alongside the song', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', { value: undefined })
    const nativePlay = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      if (this.loop && !this.isConnected) {
        this.dataset.testLoop = 'true'
        document.body.append(this)
      }
      return nativePlay.call(this)
    }
  })
  await page.goto('/radio.html')
  await button(page, '播放').click()
  const loop = page.locator('audio[data-test-loop]')
  await expect
    .poll(() => loop.evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(0)
  await expect(loop).toHaveJSProperty('loop', true)
  await button(page, '暂停').click()
  await expect(loop).toHaveJSProperty('paused', true)
})

test('a timer paused in its first second can resume or reset', async ({ page }) => {
  await page.goto('/radio.html')
  await button(page, '专注计时').click()
  await button(page, '开始专注').click()
  await button(page, '暂停计时').click()
  await expect(button(page, '继续专注')).toBeVisible()
  await button(page, '重置').click()
  await expect(button(page, '开始专注')).toBeVisible()
})

test('music is opt-in, seekable, and follows the current station', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/audio/')) requests.push(r.url())
  })
  await page.goto('/radio.html')
  await expect(page.locator('h1')).toHaveText('落日海岸')
  expect(requests).toHaveLength(0)
  const slider = page.getByRole('slider', { name: '播放进度' })
  await slider.fill('63')
  await button(page, '播放').click()
  await expect(button(page, '暂停')).toBeVisible()
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(63.1)
  await expect.poll(() => requests.some((url) => url.endsWith('/surf.mp3'))).toBe(true)
  await button(page, '下一频道').click()
  await expect(page).toHaveURL(/#rain$/)
  await expect(page.locator('h1')).toHaveText('霓虹夜雨')
  await expect(button(page, '暂停')).toBeVisible()
  await expect.poll(() => requests.some((url) => url.endsWith('/shower.mp3'))).toBe(true)
  await button(page, '暂停').click()
  await expect(button(page, '播放')).toBeVisible()
  await button(page, '切换到极光雪境').click()
  await expect(slider).toHaveValue('0')
  await expect(button(page, '播放')).toBeVisible()
  expect(requests.some((url) => url.endsWith('/snow.mp3'))).toBe(false)
})

test('a track finishing loops or moves to the next station as selected', async ({ page }) => {
  await page.goto('/radio.html#train')
  await button(page, '播放').click()
  const seek = page.getByRole('slider', { name: '播放进度' })
  await expect(button(page, '暂停')).toBeVisible()
  await seek.fill('143.5')
  await expect(page).toHaveURL(/#coast$/)
  await expect(button(page, '暂停')).toBeVisible()
  await button(page, '列表循环，切换播放模式').click()
  await seek.fill('125.5')
  await expect.poll(async () => Number(await seek.inputValue())).toBeLessThan(5)
  await expect(page).toHaveURL(/#coast$/)
  await expect(button(page, '暂停')).toBeVisible()
})

test('mix settings, favorites and mute behave independently', async ({ page }) => {
  await page.goto('/radio.html')
  await button(page, '收藏频道').click()
  await button(page, '氛围混音').click()
  const wave = page.getByRole('slider', { name: '海浪音量' })
  await wave.fill('72')
  await button(page, '开启雨声').click()
  await expect(page.getByRole('slider', { name: '雨声音量' })).toHaveValue('40')
  await button(page, '关闭海浪').click()
  await expect(wave).toHaveValue('0')
  await button(page, '开启海浪').click()
  await expect(wave).toHaveValue('72')
  await page.keyboard.press('Escape')
  await button(page, '静音').click()
  await expect(page.getByRole('slider', { name: '总音量' })).toHaveValue('0')
  await button(page, '取消静音').click()
  await button(page, '切换到霓虹夜雨').click()
  await button(page, '氛围混音').click()
  await expect(wave).toHaveValue('0')
  await page.reload()
  await button(page, '频道列表').click()
  await page.getByRole('button', { name: /我的收藏/ }).click()
  await expect(page.locator('.station-card')).toHaveCount(1)
  await page.getByRole('button', { name: /收听\s*落日海岸/ }).click()
  await expect(button(page, '暂停')).toBeVisible()
  await button(page, '氛围混音').click()
  await expect(wave).toHaveValue('72')
  await button(page, '恢复默认').click()
  await expect(wave).toHaveValue('32')
})

test('timer survives closing the panel and pauses playback on expiry', async ({ page }) => {
  await page.clock.install()
  await page.goto('/radio.html')
  await button(page, '专注计时').click()
  await button(page, '自定义').click()
  await page.getByRole('spinbutton').fill('0')
  await expect(button(page, '开始专注')).toBeDisabled()
  await page.getByRole('spinbutton').fill('1')
  await button(page, '开始专注').click()
  await page.clock.fastForward(11000)
  await button(page, '暂停计时').click()
  const timer = page.getByRole('timer')
  const paused = await timer.innerText()
  await page.clock.fastForward(5000)
  await expect(timer).toHaveText(paused)
  await button(page, '继续专注').click()
  await button(page, '关闭').click()
  await expect(button(page, '暂停')).toBeVisible()
  await page.clock.fastForward(61000)
  await expect(button(page, '播放')).toBeVisible()
  await expect(page.locator('.timer-tool')).toContainText('专注')
})

test('rapid switches and unavailable audio can be recovered without a reload', async ({ page }) => {
  await page.route('**/audio/coast.mp3', (route) => route.abort('failed'))
  await page.goto('/radio.html')
  await button(page, '播放').click()
  await expect(page.getByRole('status')).toContainText('无法播放')
  await page.unroute('**/audio/coast.mp3')
  await button(page, '播放').click()
  await expect(button(page, '暂停')).toBeVisible()
  await page.evaluate(() => {
    for (const el of document.querySelectorAll<HTMLButtonElement>('.scenes button')) el.click()
  })
  await expect(page.locator('h1')).toHaveText('星河列车')
  await expect(button(page, '暂停')).toBeVisible()
  await expect
    .poll(async () => Number(await page.getByRole('slider', { name: '播放进度' }).inputValue()))
    .toBeGreaterThan(0)
})
