# LIFANG · 如果你是一颗星球

在浏览器里用名字造星。拖动行星，选择一片海或一场风暴，听着自己喜欢的音乐看日出。也可以写一句话，寄给另一颗星球上的人。

![星球工坊首页](docs/planet.webp)

## 玩法

- **单星创造**　输入名字，或点「随机生成」。相同名字、相同初始条件会得到相同的星球。也可以先选中一种地貌再生成。
- **双星相遇**　输入两个名字，或从单星作品点「和朋友相遇」。通过两个名字按钮切换当前编辑对象。
- **改变星球**　拖动旋转，单击拉近。选中星球后也可用方向键旋转。下方有六种地貌，生成后可调整色相、卫星数量、星环和造型。
- **音乐律动**　点左下角或将音频文件拖入网页。可多选、循环播放、换曲或移除。支持 Web Audio 的浏览器会用频谱驱动光晕和刻度。暂停自转也会暂停律动。设备必须支持所选音频的本地解码。
- **收藏与分享**　点爱心存入「我的星系」。点链接图标可附上最多 100 个字符的留言。朋友打开链接后可单独查收来信，写完回信需自行分享新链接。
- **保存图片**　下载无字手机壁纸（1440 × 2880）、方形头像（1440 × 1440）或带名字的纪念星卡（1440 × 2160）。导出时重新计算高分辨率球面，保留当前的旋转角度。留言不会画进图片。

星球、观测值与文字故事属于创作设定。浏览器仅在本机读取音乐，不把音频上传给服务器。收藏保存在当前浏览器的 `localStorage`，最多 100 项。清除站点数据会清空收藏。名字、外观和可选的留言保存在分享链接的 URL 片段中，任何拿到链接的人都能读到，避免填写敏感信息。

旧版 [立方电台](docs/radio.md) 保留在 `/radio.html`。原来的频道链接（例如 `/#rain`）仍可访问。首页不会加载电台的 MP3。

## 开发与测试

建议使用 Node.js 24 和 npm。运行环境必须满足 [package.json](package.json) 中的版本要求。

```sh
npm ci
npm run dev
```

```sh
# 代码格式、静态检查、单元测试、类型检查和生产构建
npm run check

# 在生产构建上运行 Chromium 测试
npx playwright install chromium
npm run test:e2e
```

## 部署

这是一个静态多页面应用。Vercel 使用仓库根目录和 [vercel.json](vercel.json)，运行 `npm run build` 后发布 `dist`。不需要密钥、数据库或自定义环境变量。

Vite 构建时使用 Vercel 的 [VERCEL_PROJECT_PRODUCTION_URL](https://vercel.com/docs/environment-variables/system-environment-variables#vercel_project_production_url) 生成分享预览地址。站内复制的分享链接使用实际访问域名。换域名后，需在域名服务商处确认 DNS 记录与项目的 Domains 页面一致。

## 项目结构

| 位置                                                     | 作用                                         |
| -------------------------------------------------------- | -------------------------------------------- |
| `src/main.tsx`、`src/orbit/OrbitApp.tsx`                 | 首页、创建与收藏、链接状态                   |
| `src/orbit/worlds.ts`                                    | 基于名字的确定性生成、双星故事、分享链接校验 |
| `src/orbit/surface.ts`、`renderer.ts`                    | 球面投影、昼夜光照、星环阴影、卫星和大气     |
| `src/orbit/Stage.tsx`、`light.ts`                        | 画布、手势、惯性、星光轨迹与音频频谱         |
| `src/orbit/Controls.tsx`、`Poster.tsx`、`Soundtrack.tsx` | 控件、高分辨率导出、本地音乐                 |
| `public/cosmos/`                                         | 程序生成的星云、球面纹理、缩略图             |
| `src/radio.tsx`、`src/App.tsx`                           | 独立的立方电台入口和播放器                   |
| `tests/`                                                 | Vitest 单元测试和 Playwright 浏览器测试      |

界面使用 Outfit、Syne 和 Noto Serif SC。中文标题字体按所需字形裁剪，扩充星名时记得同步字形。许可见 [字体目录](public/fonts) 与 [第三方声明](public/third-party-notices.txt)。
