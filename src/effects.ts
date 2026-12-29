import type { Station } from './stations'

const tau = Math.PI * 2
const random = (a: number, b: number) => a + Math.random() * (b - a)
type Spark = { x: number; y: number; age: number; angle: number; speed: number }

// Positions in the artwork use normalized coordinates. match object-fit: cover,
// so reflections stay on the water even as the viewport changes shape.
export function animate(canvas: HTMLCanvasElement, station: Station) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const id = station.id
  const count = { coast: 52, rain: 210, snow: 124, meadow: 42, train: 64 }[id]
  const particles = Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: random(0.18, 1),
    phase: random(0, tau),
  }))
  const flashes: Spark[] = []
  let w = 0,
    h = 0,
    iw = 0,
    ih = 0,
    left = 0,
    top = 0,
    scale = 1,
    time = 0,
    last = 0,
    frameId = 0
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    const dpr = Math.min(1.5, devicePixelRatio || 1)
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    const ratio = 1672 / 941
    iw = Math.max(w, h * ratio)
    ih = iw / ratio
    scale = ih / 941
    left = (w - iw) * (parseFloat(getComputedStyle(canvas).getPropertyValue('--focus')) / 100)
    top = (h - ih) * 0.48
  }
  function click(event: PointerEvent) {
    if (
      event.button !== 0 ||
      !(event.target instanceof HTMLElement) ||
      !event.target.closest('main') ||
      event.target.closest('button, input, dialog, a, header, footer')
    )
      return
    const rect = canvas.getBoundingClientRect()
    for (let i = 0; i < 11; i++)
      flashes.push({
        x: event.clientX - rect.x,
        y: event.clientY - rect.y,
        angle: random(0, tau),
        speed: random(27, 115),
        age: 0,
      })
    if (flashes.length > 66) flashes.splice(0, flashes.length - 66)
  }
  function draw(c: CanvasRenderingContext2D, dt: number) {
    c.clearRect(0, 0, w, h)
    if (id === 'coast' || id === 'snow') {
      // The light pool has a narrow core and a wider, softer penumbra.
      const x = left + iw * (id === 'coast' ? 0.574 : 0.93),
        y = top + ih * (id === 'coast' ? 0.637 : 0.782)
      const radius = (150 + 12 * Math.sin(time * 1.1)) * scale
      const glow = c.createRadialGradient(x, y, 0, x, y, radius)
      glow.addColorStop(0, 'rgba(255,214,97,.42)')
      glow.addColorStop(1, 'rgba(255,133,66,0)')
      c.globalCompositeOperation = 'screen'
      c.fillStyle = glow
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      c.globalCompositeOperation = 'source-over'
    }
    for (const [i, p] of particles.entries()) {
      const z = p.z,
        a = p.phase
      const flicker = 0.5 + 0.5 * Math.cos(a + time * (1 + z))
      let x = p.x * w,
        y: number
      if (id === 'rain') {
        y = ((p.y * (h + 50) + time * (400 + z * 510)) % (h + 50)) - 25
        x -= y * 0.04
        if (x > w * 0.66 && y < h * 0.99) continue
        c.strokeStyle = 'rgba(192,232,255,' + (0.1 + z * 0.21) + ')'
        c.lineWidth = z * 0.82
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + z, y - 24 * z)
        c.stroke()
      } else if (id === 'coast' && i < 32) {
        const py = 0.69 + p.y * 0.076
        const px = 0.574 + (p.x - 0.5) * (0.04 + 0.17 * p.y) - 0.027 * p.y
        if (px > 0.62 - p.y * 0.055) continue
        x = left + iw * px + Math.sin(time * 1.3 + a) * 3
        y = top + ih * py + Math.cos(time * 1.7 + a) * 1.5
        c.fillStyle =
          'rgba(255,248,184,' + Math.pow(0.5 + 0.5 * Math.sin(time * 3.1 + a * 2), 3) * 0.94 + ')'
        c.fillRect(x, y, (2 + 13 * z) * scale, (1 + z) * scale)
      } else if (id === 'train') {
        x = left + iw * p.x * 0.64
        y = top + ih * p.y * 0.5
        const r = 0.4 + z
        c.fillStyle = 'rgba(255,242,220,' + flicker * 0.84 + ')'
        c.fillRect(x, y, r, r)
        if (i % 7 === 0 && flicker > 0.77) {
          c.fillRect(x - 2.4, y, 6, 0.65)
          c.fillRect(x, y - 2.6, 0.65, 7)
        }
      } else {
        const snow = id === 'snow',
          petals = id === 'meadow' && i % 4 === 0
        x =
          ((p.x * (w + 46) + time * (snow ? 6 : 20) * z) % (w + 46)) -
          23 +
          Math.cos(time * 0.76 + a) * 13
        y =
          ((p.y * (h + 48) + time * (snow ? 39 : 10) * z) % (h + 48)) -
          24 +
          Math.sin(time * 0.94 + a) * 9
        const r = 0.4 + z * z * (snow ? 2.35 : 1.9)
        c.fillStyle = snow
          ? 'rgba(255,255,255,' + (0.22 + flicker * 0.64) + ')'
          : 'rgba(255,236,178,' + (0.13 + flicker * 0.65) + ')'
        c.beginPath()
        c.ellipse(
          x,
          y,
          petals ? 6 * z : r,
          petals ? 0.35 + flicker * 2.2 : r,
          time * 0.9 + a,
          0,
          tau,
        )
        c.fill()
      }
    }
    if (id === 'train') {
      const t = (time % 9) / 1.4
      if (t < 1) {
        const x = left + iw * (0.55 - t * 0.25),
          y = top + ih * (0.03 + t * 0.31)
        const length = iw * 0.09
        const tail = c.createLinearGradient(x, y, x + length, y - length * 0.7)
        tail.addColorStop(0, 'rgba(255,249,252,' + Math.sin(Math.PI * t) + ')')
        tail.addColorStop(1, 'rgba(255,233,255,0)')
        c.strokeStyle = tail
        c.lineWidth = 1.65
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + length, y - length * 0.7)
        c.stroke()
      }
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const s = flashes[i]
      s.age += dt
      if (s.age > 1) {
        flashes.splice(i, 1)
        continue
      }
      const d = s.speed * (1 - Math.exp(-s.age * 3))
      const x = s.x + Math.cos(s.angle) * d,
        y = s.y + Math.sin(s.angle) * d + s.age * s.age * 36
      const size = 3.4 * (1 - s.age)
      c.globalAlpha = 1 - s.age
      c.fillStyle = i % 2 ? station.tint : '#fff'
      c.fillRect(x - size, y, size * 2, 1)
      c.fillRect(x, y - size, 1, size * 2)
    }
    c.globalAlpha = 1
  }
  const render = (now: number) => {
    frameId = requestAnimationFrame(render)
    if (now - last < 1000 / 32 || !w || !h) return
    const dt = Math.min(0.055, (now - last) / 1000)
    last = now
    time += dt
    draw(ctx, dt)
  }
  function visibility() {
    cancelAnimationFrame(frameId)
    if (!document.hidden) frameId = requestAnimationFrame(render)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  visibility()
  document.addEventListener('visibilitychange', visibility)
  document.addEventListener('pointerdown', click)
  return () => {
    cancelAnimationFrame(frameId)
    observer.disconnect()
    document.removeEventListener('visibilitychange', visibility)
    document.removeEventListener('pointerdown', click)
    ctx.clearRect(0, 0, w, h)
  }
}
