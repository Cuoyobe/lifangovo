import { useEffect, useRef, useState } from 'react'
import { Download, Link2, ImageDown } from 'lucide-react'
import { stationLink, sceneUrl, type Station } from '../stations'

async function drawCard(canvas: HTMLCanvasElement, station: Station, message: string) {
  const image = new Image()
  image.src = sceneUrl(station.id)
  await Promise.all([
    image.decode(),
    document.fonts.load('124px SceneTitle', station.name),
    document.fonts.load('56px Aurore'),
    document.fonts.load('700 36px "Outfit Variable"'),
  ])
  const c = canvas.getContext('2d')
  if (!c) throw new Error()
  c.drawImage(image, 0, 0, canvas.width, canvas.height)
  const gradient = c.createLinearGradient(0, 0, 1100, 0)
  gradient.addColorStop(0, '#061531b3')
  gradient.addColorStop(0.65, '#06153165')
  gradient.addColorStop(1, '#06153100')
  c.fillStyle = gradient
  c.fillRect(0, 0, 1100, canvas.height)
  c.fillStyle = '#fff'
  c.font = '900 36px "Outfit Variable",sans-serif'
  c.fillText('LIFANG', 85, 102)
  c.fillStyle = station.tint
  c.fillText('FM', 223, 102)
  c.save()
  c.translate(76, 429)
  c.rotate(-0.053)
  c.fillStyle = '#fff'
  c.font = '148px SceneTitle,sans-serif'
  c.fillText(station.name, 0, 0)
  c.fillStyle = station.tint
  c.font = '70px Aurore,cursive'
  c.fillText(station.english, 210, 91)
  c.restore()
  c.font = '500 36px "Microsoft YaHei",sans-serif'
  c.fillStyle = '#fff'
  c.shadowColor = 'rgba(0,0,0,.85)'
  c.shadowBlur = 12
  let line = '',
    y = 589
  for (const char of message.trim() || station.caption) {
    if (c.measureText(line + char).width > 760) {
      c.fillText(line, 91, y)
      y += 58
      line = ''
    }
    line += char
  }
  c.fillText(line, 91, y)
  c.font = '600 29px "Outfit Variable",sans-serif'
  c.fillText('FM ' + station.frequency + '     /     ' + station.title, 90, 855)
  c.shadowBlur = 0
  c.strokeStyle = '#ffffffa6'
  c.lineWidth = 2
  c.strokeRect(32, 32, canvas.width - 64, canvas.height - 64)
}

export function Postcard({ station: initialStation }: { station: Station }) {
  // A track can end while someone is writing. Keep the artwork and its link together.
  const [station] = useState(initialStation)
  const ref = useRef<HTMLCanvasElement>(null)
  const [note, setNote] = useState('')
  const [ready, setReady] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [manual, setManual] = useState(false)
  const url = stationLink(station.id)
  useEffect(() => {
    let ignore = false
    const work = document.createElement('canvas')
    work.width = 1672
    work.height = 941
    drawCard(work, station, note)
      .then(() => {
        if (ignore) return
        ref.current?.getContext('2d')?.drawImage(work, 0, 0)
        setReady(true)
      })
      .catch(() => {
        if (!ignore) setFeedback('暂时无法绘制明信片，仍可分享链接或保存原图。')
      })
    return () => {
      ignore = true
    }
  }, [note, station])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setFeedback('已复制频道链接，不含私人留言。')
    } catch {
      setManual(true)
      setFeedback('请选中并复制下方链接。')
    }
  }
  function save() {
    const link = document.createElement('a')
    link.href = ref.current!.toDataURL('image/png')
    link.download = 'LIFANG-' + station.id + '.png'
    link.click()
  }
  return (
    <div className="postcard">
      <canvas width={1672} height={941} aria-label={station.name + '明信片'} role="img" ref={ref} />
      <label>
        写一句话 <span>{note.length} / 36</span>
        <input
          placeholder={station.caption}
          value={note}
          maxLength={36}
          onChange={(e) => {
            setReady(false)
            setNote(e.target.value)
            setFeedback('')
          }}
        />
      </label>
      <div className="card-actions">
        <button className="small-btn primary" disabled={!ready} onClick={save}>
          <Download />
          保存明信片
        </button>
        <button className="small-btn" onClick={copy}>
          <Link2 />
          复制频道链接
        </button>
      </div>
      {manual && (
        <input aria-label="频道链接" readOnly value={url} onFocus={(e) => e.target.select()} />
      )}
      <p role="status" className="hint">
        {feedback || '留言只会出现在保存的图片上。'}
      </p>
      <a
        className="get-art"
        download={'LIFANG-' + station.id + '.webp'}
        href={sceneUrl(station.id)}
      >
        <ImageDown size={17} />
        下载无字壁纸
      </a>
    </div>
  )
}
