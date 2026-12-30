import { useEffect, useState } from 'react'
import { Download, Image as ImageIcon } from 'lucide-react'
import type { Camera } from './renderer'
import { type System, describe, connection, attributes } from './worlds'
import { skyLayer, stars, compose, paint, prepare } from './renderer'
import { asset, context, type Context } from './surface'

const options = [
  { name: '手机壁纸', width: 1440, height: 2880 },
  { name: '头像', width: 1440, height: 1440 },
  { name: '纪念星卡', width: 1440, height: 2160 },
] as const
function text(
  ctx: Context,
  value: string,
  size: number,
  y: number,
  color: string,
  spacing = 0,
  font = 'Outfit, "Microsoft Yahei", sans-serif',
) {
  ctx.fillStyle = color
  ctx.font = size + 'px ' + font
  ctx.letterSpacing = spacing + 'px'
  ctx.textAlign = 'center'
  ctx.fillText(value, ctx.canvas.width / 2, y, ctx.canvas.width * 0.868)
}

async function renderPoster(
  system: System,
  camera: ReturnType<Camera['snapshot']>,
  format: number,
) {
  const { width, height } = options[format]
  const positions = compose(width, height, system.length === 2, format === 1 ? 'square' : 'poster')
  if (format === 0)
    positions.forEach((pos) => {
      pos.y += height * 0.055
    })
  const [sky, bodies] = await Promise.all([
    asset('sky'),
    prepare(system, positions),
    document.fonts.ready,
  ])
  const canvas = skyLayer(sky, width, height)
  const ctx = context(canvas)
  stars(ctx, width, height, camera.time, 0, positions[0])
  paint(ctx, bodies, positions, camera.poses, camera.time)
  if (format === 2) {
    const { style, id, name } = attributes(system[0])
    const label = system.length === 1 ? name : connection(system).title
    const en = system.length === 1 ? style.en.toUpperCase() + '    /    ' + id : 'BINARY SYSTEM'
    text(ctx, 'LIFANG', 49, 142, 'white', 3, 'Syne')
    text(ctx, system.map((p) => p.name).join('   ×   '), 48, 1704, '#ffdbb2', 4)
    text(ctx, label, 132, 1880, 'white', 16, 'OrbitSerif, serif')
    text(ctx, en, 30, 1992, '#e0e4ed', 11)
    ctx.fillStyle = '#ffffff45'
    ctx.fillRect(width * 0.42, 1580, width * 0.16, 2)
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error('Image encoding failed'))),
      'image/png',
    ),
  )
}

export function Poster({ system, camera }: { system: System; camera: Camera }) {
  const [pose] = useState(() => camera.snapshot())
  const [format, setFormat] = useState(0)
  const [output, setOutput] = useState<{ url: string; format: number }>()
  const [fail, setFail] = useState(false)
  const option = options[format]
  const url = output?.format === format ? output.url : undefined
  useEffect(() => {
    let disposed = false,
      link = ''
    const frame = requestAnimationFrame(() => {
      void renderPoster(system, pose, format)
        .then((image) => {
          if (disposed) return
          link = URL.createObjectURL(image)
          setOutput({ url: link, format })
        })
        .catch(() => {
          if (!disposed) setFail(true)
        })
    })
    return () => {
      cancelAnimationFrame(frame)
      disposed = true
      if (link) URL.revokeObjectURL(link)
    }
  }, [format, pose, system])
  return (
    <div className="export">
      <div className="pill-set">
        {options.map((item, index) => (
          <button
            key={index}
            aria-pressed={index === format}
            onClick={() => {
              if (index !== format) {
                setOutput(undefined)
                setFail(false)
                setFormat(index)
              }
            }}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="proof">
        {fail ? (
          <p>生成失败，请关闭后再试。</p>
        ) : url ? (
          <img alt={option.name + '预览'} src={url} />
        ) : (
          <span>
            <ImageIcon size={20} />
            正在绘制星空…
          </span>
        )}
      </div>
      <p>
        PNG · {option.width} × {option.height} · 可长按图片保存
      </p>
      <a
        className="sun-button"
        aria-disabled={!url}
        href={url}
        download={'LIFANG-' + describe(system[0].kind).en + '-' + option.name + '.png'}
      >
        <Download size={18} />
        下载{option.name}
      </a>
    </div>
  )
}
