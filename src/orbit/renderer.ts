import { type Planet, type System, prng, attributes, clamp } from './worlds'
import {
  type Context,
  asset,
  makeCanvas,
  context,
  texture,
  sphere,
  ringLayer,
  tau,
} from './surface'

export type Position = { x: number; y: number; r: number }
export type Pose = { turn: number; tilt: number }
export class Camera {
  poses: Pose[] = [
    { turn: 0, tilt: 0 },
    { turn: 0, tilt: 0 },
  ]
  time = 0
  reset() {
    this.time = 0
    for (const pose of this.poses) {
      pose.turn = 0
      pose.tilt = 0
    }
  }
  rotate(which: number, turn: number, tilt: number) {
    this.poses[which].turn += turn
    this.poses[which].tilt += tilt
  }
  tick(elapsed: number) {
    this.time += elapsed
  }
  snapshot() {
    return { poses: this.poses.map((p) => ({ ...p })), time: this.time }
  }
}
export type Place = 'stage' | 'immersive' | 'poster' | 'square' | 'icon'
export function compose(
  w: number,
  h: number,
  duo: boolean,
  place: Place,
  compact = false,
): Position[] {
  const centered = place !== 'stage' || compact,
    square = place === 'square' || place === 'icon'
  const x = w * (centered ? 0.5 : 0.689)
  const y = h * (place === 'poster' ? 0.446 : place === 'stage' && !compact ? 0.47 : 0.5)
  const r = Math.min(
    w *
      (place === 'icon'
        ? 0.34
        : square
          ? 0.331
          : place === 'poster'
            ? 0.37
            : compact
              ? 0.353
              : place === 'immersive'
                ? 0.345
                : 0.221),
    h * (centered ? 0.352 : 0.341),
  )
  if (!duo) return [{ x, y, r }]
  const size = square || compact || place === 'poster' ? Math.min(w * 0.223, h * 0.245) : r * 0.665
  return [
    { x: x + size * 0.79, y: y - size * 0.73, r: size * 0.92 },
    { x: x - size * 0.72, y: y + size * 0.65, r: size },
  ]
}
export function glow(
  ctx: Context,
  x: number,
  y: number,
  radius: number,
  color: string,
  power: number,
  hard = 0.18,
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, color)
  g.addColorStop(hard, color + '80')
  g.addColorStop(hard + (1 - hard) * 0.44, color + '28')
  g.addColorStop(1, color + '00')
  ctx.save()
  ctx.globalAlpha *= power
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = g
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  ctx.restore()
}
function shine(ctx: Context, x: number, y: number, r: number, intensity: number, color: string) {
  ctx.save()
  ctx.globalAlpha *= intensity
  ctx.translate(x, y)
  glow(ctx, 0, 0, r * 2.3, color, 0.35)
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = color
  ctx.beginPath()
  for (let j = 0; j < 8; j++) {
    const d = j % 2 === 0 ? r : r * 0.139
    const a = (j / 8) * tau
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d * 1.31)
  }
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, 0, Math.max(0.6, r * 0.19), 0, tau)
  ctx.fill()
  ctx.restore()
}
function makeFlare(r: number, color: string) {
  const canvas = makeCanvas(r * 2),
    ctx = context(canvas)
  glow(ctx, r, r, r, color, 0.42, 0.17)
  glow(ctx, r, r, r * 0.45, color, 0.5)
  glow(ctx, r, r, r * 0.16, '#fff3e2', 0.74)
  glow(ctx, r, r, r * 0.053, '#ffffff', 0.97)
  ctx.translate(r, r)
  ctx.scale(1, 0.015)
  glow(ctx, 0, 0, r, '#ffe8c5', 0.42)
  return canvas
}
function atmosphere(radius: number, color: string) {
  const side = radius * 1.58
  const canvas = makeCanvas(side * 2)
  const ctx = context(canvas)
  ctx.translate(side, side)
  const g = ctx.createRadialGradient(0, 0, radius * 0.994, 0, 0, side)
  g.addColorStop(0, '#f5fffa')
  g.addColorStop(0.012, color + 'e2')
  g.addColorStop(0.048, color + '89')
  g.addColorStop(0.15, color + '41')
  g.addColorStop(0.4, color + '16')
  g.addColorStop(1, color + '00')
  ctx.fillStyle = g
  ctx.fillRect(-side, -side, side * 2, side * 2)
  ctx.globalCompositeOperation = 'destination-in'
  const mask = ctx.createLinearGradient(0, 0, -0.52 * radius, -0.82 * radius)
  mask.addColorStop(0, '#ffffff11')
  mask.addColorStop(0.3, '#ffffff60')
  mask.addColorStop(1, '#ffffffff')
  ctx.fillStyle = mask
  ctx.fillRect(-side, -side, side * 2, side * 2)
  return canvas
}
export function skyLayer(image: HTMLImageElement, w: number, h: number) {
  const canvas = makeCanvas(w, h),
    ctx = context(canvas)
  const scale = Math.max(w / image.width, h / image.height)
  ctx.drawImage(
    image,
    (w - image.width * scale) * 0.68,
    (h - image.height * scale) / 2,
    image.width * scale,
    image.height * scale,
  )
  const shade = ctx.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, '#00030c50')
  shade.addColorStop(0.48, '#00030c00')
  shade.addColorStop(1, '#00030c72')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)
  return canvas
}
export function stars(
  ctx: Context,
  w: number,
  h: number,
  t: number,
  warp: number,
  anchor: Position,
) {
  const rnd = prng(838959)
  const scale = clamp(Math.sqrt((w * h) / 1200000), 0.7, 1.8)
  for (let i = 0; i < (warp ? 710 : 196); i++) {
    const px = rnd() * w,
      py = rnd() * h,
      r = rnd() ** 5
    const speed = rnd() * 1.7 + 0.4
    const dx = px - anchor.x,
      dy = py - anchor.y
    const shimmer = 0.61 + 0.38 * Math.sin(t * speed + px + py)
    if (warp) {
      const u = warp * 0.75 * (0.4 + r)
      ctx.strokeStyle = 'rgba(205,230,255,' + shimmer * warp * 0.64 + ')'
      ctx.lineWidth = 0.6 + r
      ctx.beginPath()
      ctx.moveTo(px + dx * u, py + dy * u)
      ctx.lineTo(px + dx * u * 1.58, py + dy * u * 1.58)
      ctx.stroke()
    } else if (i < 13) {
      shine(ctx, px, py, (2 + 4 * r) * scale, shimmer, i % 3 ? '#e0f3ff' : '#ffd7b3')
    } else {
      ctx.fillStyle = 'rgba(230,240,255,' + shimmer * 0.75 + ')'
      ctx.beginPath()
      ctx.arc(px, py, (0.5 + r) * scale, 0, tau)
      ctx.fill()
    }
  }
  // An occasional meteor, with a bright head and a fading tail.
  if (t > 0) {
    const period = Math.floor(t / 6.3)
    const p = t / 6.3 - period
    if (p < 0.23) {
      const n = prng(76805 + period * 731)
      const x = (n() * 0.82 + 0.21 - p * 0.86) * w,
        y = (n() * 0.48 + p * 0.87) * h
      const dx = 105 * scale,
        dy = -68 * scale
      const tail = ctx.createLinearGradient(x, y, x + dx, y + dy)
      tail.addColorStop(0, '#fffbf2')
      tail.addColorStop(0.35, '#cee7ff73')
      tail.addColorStop(1, '#cedeff00')
      ctx.save()
      ctx.globalAlpha = Math.sin((p / 0.23) * Math.PI) * 0.8
      ctx.strokeStyle = tail
      ctx.lineWidth = 1.25 * scale
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + dx, y + dy)
      ctx.stroke()
      glow(ctx, x, y, 6 * scale, '#c5e9ff', 1)
      ctx.restore()
    }
  }
}

export type Body = ReturnType<typeof makeBody>
export function makeBody(
  planet: Planet,
  radius: number,
  map: HTMLImageElement,
  moonMap: HTMLImageElement,
  tiny = false,
) {
  const attr = attributes(planet)
  const { style } = attr
  const r = Math.max(12, Math.ceil(radius))
  const globe = sphere(r, texture(map, planet.hue, 2 * r), planet)
  const aura = atmosphere(r, style.color)
  const rings = planet.rings ? ringLayer(r, planet) : null
  const flare = makeFlare(Math.max(r * 0.83, 12), style.color)
  const moons =
    !tiny && planet.moons
      ? sphere(Math.max(12, Math.ceil(r * 0.15)), texture(moonMap, 0, 128), planet, true)
      : null
  const debris = prng(attr.seed)
  const dust = Array.from({ length: Math.round(980 * clamp(r / 320, 0.25, 2)) }, () => {
    const angle = debris() * tau,
      d = 1.84 + debris() ** 1.64 * 0.48
    return {
      x: Math.cos(angle) * d,
      y: Math.sin(angle) * attr.openness * d,
      size: debris() ** 4 * 0.0039 + 0.00055,
    }
  })
  function draw(ctx: Context, pos: Position, pose: Pose, time: number, energy: number) {
    const size = pos.r
    ctx.save()
    ctx.translate(pos.x, pos.y)
    ctx.rotate(pose.tilt + attr.tilt)
    ctx.scale(size / r, size / r)
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(aura, -aura.width / 2, -aura.height / 2)
    ctx.globalCompositeOperation = 'source-over'
    function drawRing(front: boolean) {
      if (!rings) return
      const { canvas: c, height: h, width: w } = rings
      const stretch = planet.name ? 1 + ((attr.seed % 11) - 5) * 0.011 : 1
      ctx.drawImage(c, 0, front ? h : 0, 2 * w, h, -w * stretch, front ? 0 : -h, 2 * w * stretch, h)
      if (tiny) return
      ctx.fillStyle = '#fce1c3'
      for (const grain of dust) {
        if (grain.y >= 0 !== front) continue
        const sz = grain.size * r
        ctx.globalAlpha = clamp(grain.size * 153, 0.13, 0.78)
        ctx.fillRect(grain.x * r, grain.y * r, Math.max(0.6, sz), Math.max(0.6, sz))
      }
      ctx.globalAlpha = 1
    }
    drawRing(false)
    const rot = attr.spin + pose.turn + time / (attr.day * 2.4 + 36)
    ctx.drawImage(globe.render(rot), -r, -r)
    drawRing(true)
    const sunX = -0.558 * r,
      sunY = -0.828 * r
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 0.8 + energy * 0.2
    ctx.drawImage(flare, sunX - flare.width / 2, sunY - flare.height / 2)
    ctx.restore()
    if (energy > 0.015) glow(ctx, sunX, sunY, r * 1.1, style.color, 0.74 * energy)
    ctx.restore()
    if (!moons) return
    const moon = moons.render(rot * 0.79)
    for (let j = 0; j < planet.moons; j++) {
      const phase =
        [-2.49, 0.91, -0.78][j] +
        0.12 *
          Math.sin(
            time * (0.098 + j * 0.023) +
              pose.turn * 5 +
              pose.tilt * 0.9 +
              (planet.name ? attr.seed % 43 : 0),
          )
      const mr = [0.069, 0.092, 0.041][j] * size
      const distance = [1.32, 1.29, 1.21][j] * size
      const x = Math.cos(phase) * distance,
        y = Math.sin(phase) * distance
      ctx.save()
      ctx.translate(pos.x + x, pos.y + y)
      ctx.rotate(attr.tilt - 0.15 - j * 0.24)
      glow(ctx, 0, 0, mr * 1.76, style.color, 0.115)
      ctx.drawImage(moon, -mr, -mr, 2 * mr, 2 * mr)
      ctx.restore()
    }
  }
  return { draw, planet }
}
export async function prepare(
  system: System,
  positions: Position[],
  tiny = false,
  signal?: AbortSignal,
) {
  const [moon, ...maps] = await Promise.all([
    asset('moon'),
    ...system.map((item) => asset(item.kind)),
  ])
  // Rapid swatch changes can outlive a pending image decode.
  if (signal?.aborted) return []
  return system.map((planet, index) =>
    makeBody(planet, positions[index].r, maps[index], moon, tiny),
  )
}

export function paint(
  ctx: Context,
  bodies: Body[],
  positions: Position[],
  poses: Pose[],
  t: number,
  energy = 0,
) {
  for (let i = 0; i < bodies.length; i++) bodies[i].draw(ctx, positions[i], poses[i], t, energy)
}
