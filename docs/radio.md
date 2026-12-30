# LIFANG FM · 立方电台

一座用插画和声音记录旅行的小电台。按下播放，听一首曲子，也可以调低音乐，只留下窗外的雨声。

![落日海岸频道与播放器](radio.webp)

新版首页是 [造星工坊](../README.md)。电台从 `/radio.html` 进入，旧的频道链接会自动跳转。

## 五个频道

| 频道                                     | 曲目                                            | 时长 | 默认环境声 |
| ---------------------------------------- | ----------------------------------------------- | ---: | ---------- |
| [落日海岸](../public/scenes/coast.webp)  | [Tangerine Tide](../public/audio/coast.mp3)     | 2:06 | 海浪       |
| [霓虹夜雨](../public/scenes/rain.webp)   | [Window Seat](../public/audio/rain.mp3)         | 2:16 | 雨声       |
| [云上旷野](../public/scenes/meadow.webp) | [Daydream in Green](../public/audio/meadow.mp3) | 2:06 | 纯音乐     |
| [极光雪境](../public/scenes/snow.webp)   | [Embers in the Snow](../public/audio/snow.mp3)  | 2:22 | 壁炉       |
| [星河列车](../public/scenes/train.webp)  | [After Midnight](../public/audio/train.mp3)     | 2:24 | 列车       |

频率是虚构的场景设定。音乐总长 11 分 14 秒，支持列表循环、单曲循环和随机播放。

## 使用

- **切换频道**　点插画缩略图，在画面空白处左右滑动，或按左右方向键。拖动底部波形可跳到歌曲的任意位置。
- **氛围混音**　可分别调节音乐、海浪、雨声、壁炉和列车。点声道左侧的图标可关闭或恢复音量。收藏、音量、播放模式和各频道的混音仅保存在当前浏览器。
- **专注计时**　可以设定 1 到 180 分钟。关闭计时面板后倒计时继续，结束时可自动暂停。刷新或关闭网页会结束本次计时。
- **声音明信片**　分享按钮可保存带留言的 PNG 或下载无字壁纸。复制的链接只包含频道标识，留言留在本地。
- **沉浸模式**　隐藏主要控件，保留播放与退出按钮。点左上角标志可查看快捷键、开关动态效果。系统开启减少动态效果时会自动使用静态画面。

| 按键 | 操作       | 按键  | 操作           |
| ---- | ---------- | ----- | -------------- |
| 空格 | 播放或暂停 | ← / → | 切换频道       |
| M    | 静音       | L     | 收藏或取消收藏 |
| S    | 混音       | T     | 专注计时       |
| H    | 沉浸模式   | Esc   | 返回           |
| ?    | 查看帮助   |       |                |

## 开发与验证

项目使用 React、TypeScript 和 Vite。推荐使用 Node.js 24 和 npm。仓库已提交锁文件。

```sh
npm ci
npm run dev
```

```sh
# 格式、静态检查、单元测试、类型检查和生产构建
npm run check

# 使用生产构建运行浏览器测试
npx playwright install chromium
npm run test:e2e
```

浏览器测试会自行在本机 4387 端口启动预览服务。测试涵盖播放、拖动、换台、混音、计时、网络失败恢复、无障碍、屏幕适配和明信片导出。

## Vercel

直接导入本仓库，使用根目录和 `main` 分支。项目通过 [Vite](https://vercel.com/docs/frameworks/frontend/vite) 生成静态站点，配置见 [vercel.json](../vercel.json)。

| 配置             | 值              |
| ---------------- | --------------- |
| Framework Preset | Vite            |
| Build Command    | `npm run build` |
| Output Directory | `dist`          |
| 环境变量         | 无              |

所有字体、图片和音频随站点一起发布。频道链接使用当前网站的域名和 URL 片段（如 `/radio.html#rain`），直接访问或刷新频道无需额外的路由重写。

构建时，Vite 从 Vercel 提供的 [`VERCEL_PROJECT_PRODUCTION_URL`](https://vercel.com/docs/environment-variables/system-environment-variables#vercel_project_production_url) 生成分享预览地址。若未提供该变量，预览图使用本站的 `/share.jpg`。更换域名后重新构建即可，无需修改源码。

## 代码与素材

| 位置                 | 职责                                           |
| -------------------- | ---------------------------------------------- |
| `src/stations.ts`    | 频道顺序、曲目信息、主题色和默认混音           |
| `src/audio/`         | 音频播放、媒体控制、混音、按曲目提取的波形数据 |
| `src/components/`    | 播放器、频道面板、分享卡片和插画层             |
| `src/effects.ts`     | 海面反光、雨丝、飘雪和流星等 Canvas 效果       |
| `src/hooks/`         | 快捷键、触摸手势、全屏与专注计时               |
| `src/preferences.ts` | 偏好校验、本地保存和频道导航                   |
| `public/`            | 自托管的 MP3、WebP、图标和字体                 |
| `tests/`             | Vitest 单元测试和 Playwright 浏览器测试        |

主曲目使用媒体元素按需加载。Web Audio 负责环境声的循环、增益和混合，缺少该接口时使用原生音频元素。更换曲目时需同步时长与 `src/audio/waveforms.json` 中的 132 个波形采样值。中文标题字体按现有频道名裁剪，新增汉字时需要更新子集。

插画、器乐和环境声为本项目借助生成式工具创作，经过网页压缩、响度处理和循环编辑。字体使用 Outfit、Ma Shan Zheng 和 La Belle Aurore，许可见 [字体目录](../public/fonts)。图标和运行时依赖的许可见 [第三方声明](../public/third-party-notices.txt)。

设计研究参考了 [Moodist](https://github.com/remvze/moodist) 的环境声交互和 [Codrops Interlude](https://github.com/codrops/interlude) 的场景转场思路。本站独立实现播放器、场景和交互，未使用这些项目的音频或插画。
