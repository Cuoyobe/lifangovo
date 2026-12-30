import type { Context } from './surface'
import { tau } from './surface'
import { glow, type Position } from './renderer'

export class Spectrum {
  level = 0
  bins = new Float32Array(48)
  update(data: Uint8Array) {
    let total = 0
    for (let i = 0; i < data.length; i++) {
      const input = data[i] / 255
      if (i > 0 && i < 11) total += input
      this.bins[i] += (input - this.bins[i]) * 0.3
    }
    const score = Math.min(1, Math.max(0, (total / 10 - 0.23) * 1.72))
    this.level += (score ** 2 - this.level) * 0.39
  }
  clear() {
    this.level = 0
    this.bins.fill(0)
  }
  draw(ctx: Context, pos: Position, t: number, color: string) {
    if (this.level < 0.005) return
    const { x, y, r } = pos
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.translate(x, y)
    ctx.lineCap = 'round'
    ctx.lineWidth = Math.max(0.7, r * 0.004)
    ctx.strokeStyle = color
    ctx.fillStyle = '#ffdfbf'
    ctx.globalAlpha = 0.44 + this.level * 0.42
    const count = this.bins.length * 4
    for (let i = 0; i < count; i++) {
      const bin = i % this.bins.length
      const value =
        this.bins[Math.floor(i / this.bins.length) % 2 ? this.bins.length - 1 - bin : bin]
      const angle = (i / count) * tau + t * 0.055
      const dx = Math.sin(angle),
        dy = Math.cos(angle)
      const a = r * (1.037 + 0.014 * this.level)
      const b = a + r * (0.009 + value ** 3 * 0.14) * (0.6 + this.level)
      ctx.beginPath()
      ctx.moveTo(dx * a, dy * a)
      ctx.lineTo(dx * b, dy * b)
      ctx.stroke()
      if (i % 3 === 0) {
        const far = b + 0.022 * r
        ctx.beginPath()
        ctx.arc(dx * far, dy * far, (0.35 + value) * r * 0.005, 0, tau)
        ctx.fill()
      }
    }
    ctx.restore()
  }
}
interface Point {
  x: number
  y: number
  born: number
}
export class Stardust {
  private trail: Point[] = []
  private sparks: Point[] = []
  sample(e: PointerEvent, click = false) {
    const p = { x: e.clientX, y: e.clientY, born: performance.now() }
    const last = this.trail.at(-1)
    if (click) {
      this.sparks = [...this.sparks.slice(-4), p]
      this.trail = []
    }
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 20)
      this.trail = [...this.trail.slice(-15), p]
  }
  draw(ctx: Context, time: number) {
    if (!this.trail.length && !this.sparks.length) return
    const bounds = ctx.canvas.getBoundingClientRect()
    ctx.save()
    ctx.scale(ctx.canvas.width / bounds.width, ctx.canvas.height / bounds.height)
    ctx.translate(-bounds.left, -bounds.top)
    ctx.globalCompositeOperation = 'lighter'
    this.trail = this.trail.filter((p) => p.born > time - 660)
    this.sparks = this.sparks.filter((p) => p.born > time - 760)
    ctx.fillStyle = '#fff2d4'
    ctx.strokeStyle = '#fbe0b9'
    for (let i = 0; i < this.trail.length; i++) {
      const a = this.trail[i - 1],
        b = this.trail[i]
      const life = 1 - (time - b.born) / 660
      if (a && Math.hypot(b.x - a.x, b.y - a.y) < 108) {
        ctx.globalAlpha = 0.43 * life
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.82 * life
      ctx.beginPath()
      ctx.arc(b.x, b.y, Math.max(0.25, life * 1.5), 0, tau)
      ctx.fill()
      glow(ctx, b.x, b.y, 7, '#ffd489', life * 0.55)
    }
    for (const p of this.sparks) {
      const age = Math.max(0, time - p.born) / 760
      const radius = 8 + 56 * (1 - (1 - age) ** 3)
      ctx.globalAlpha = (1 - age) ** 2
      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * tau
        const d = radius * (0.72 + 0.28 * Math.sin(13 * i))
        const x = Math.cos(angle),
          y = Math.sin(angle)
        ctx.lineWidth = i % 3 === 0 ? 1.7 : 0.8
        ctx.beginPath()
        ctx.moveTo(p.x + x * d, p.y + y * d)
        ctx.lineTo(p.x + x * (d + 7 * (1 - age)), p.y + y * (d + 7 * (1 - age)))
        ctx.stroke()
      }
      glow(ctx, p.x, p.y, radius, '#ffdcaf', 0.65)
    }
    ctx.restore()
  }
}
