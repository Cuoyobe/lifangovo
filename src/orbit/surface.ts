import { clamp, prng, attributes, type Planet } from './worlds'

export type Context = CanvasRenderingContext2D
export const tau = Math.PI * 2
export function makeCanvas(width: number, height = width) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  return canvas
}
export function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  return ctx
}

const cache = new Map<string, Promise<HTMLImageElement>>()
export function asset(name: string) {
  const hit = cache.get(name)
  if (hit) return hit
  const img = new Image()
  img.decoding = 'async'
  img.src = '/cosmos/' + name + '.webp'
  const promise = img
    .decode()
    .then(() => img)
    .catch((error) => {
      cache.delete(name)
      throw error
    })
  cache.set(name, promise)
  return promise
}

type Pixels = { data: Uint8ClampedArray; width: number }
export function texture(img: HTMLImageElement, hue: number, size: number): Pixels {
  const width = size < 240 ? 512 : size < 410 ? 1024 : 2048
  const canvas = makeCanvas(width, width / 2)
  const ctx = context(canvas)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, width / 2)
  const pixels = ctx.getImageData(0, 0, width, width / 2).data
  if (hue) {
    // Rotate chroma around the neutral axis while preserving the highlights.
    const angle = (hue * Math.PI) / 180,
      cs = Math.cos(angle),
      sn = Math.sin(angle) / Math.sqrt(3)
    const a = (1 + 2 * cs) / 3,
      b = (1 - cs) / 3 - sn,
      c = (1 - cs) / 3 + sn
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i],
        g = pixels[i + 1],
        l = pixels[i + 2]
      pixels[i] = a * r + b * g + c * l
      pixels[i + 1] = c * r + a * g + b * l
      pixels[i + 2] = b * r + c * g + a * l
    }
  }
  canvas.width = 0
  return { data: pixels, width }
}
function lightColor(hex: string) {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
}
const lx = -0.52,
  ly = -0.819,
  lz = 0.242
const pi = Math.PI
// Orthographic ray/sphere intersection. Longitude, latitude, shadow and optical
// depth are constant while the world spins, so compute them once per shape.
export function sphere(radius: number, map: Pixels, planet: Planet, moon = false) {
  const size = Math.ceil(radius) * 2
  const canvas = makeCanvas(size),
    ctx = context(canvas),
    frame = ctx.createImageData(size, size)
  const { twist, openness: q, style } = attributes(planet)
  const root = Math.sqrt(1 - q * q),
    slope = q / root
  const [red, green, blue] = lightColor(style.color)
  const rad = size / 2,
    length = size * size
  const uv = new Int32Array(length),
    gain = new Float32Array(length)
  const haze = new Uint8ClampedArray(length * 4),
    mask = map.width - 1
  const lava = planet.kind === 'ember' && !moon
  const random = prng(1223)
  const spans = new Int32Array(size * 2)
  for (let row = 0; row < size; row++) {
    const y = (row + 0.5 - rad) / rad
    const span = Math.sqrt(1 - y * y) * rad
    const from = Math.max(0, Math.floor(rad - span)),
      to = Math.min(size, Math.ceil(rad + span))
    spans[row * 2] = row * size + from
    spans[row * 2 + 1] = row * size + to
    for (let col = from; col < to; col++) {
      const x = (col + 0.5 - rad) / rad
      const i = row * size + col,
        o = i * 4
      const dz = 1 - x * x - y * y
      const z = Math.sqrt(Math.max(0, dz))
      const latitude = Math.asin(clamp(y * root - z * q, -1, 1))
      const u =
        Math.atan2(x, z * root + y * q) / tau + (moon ? 0 : twist * Math.sin(latitude * 3) * 0.16)
      const v = clamp(0.5 + latitude / pi, 0, 0.999999)
      uv[i] = Math.floor((v * map.width) / 2) * map.width + (Math.round(u * map.width) & mask)
      const dot = x * lx + y * ly + z * lz
      const day = clamp((dot + 0.115) * 1.26, 0, 1)
      let shadow = 1
      if (!moon && planet.rings) {
        const t = (slope * z - y) / (ly - slope * lz)
        if (t > 0) {
          const rr = (x + t * lx) ** 2 + (y + t * ly) ** 2 + (z + t * lz) ** 2
          if (rr > 1.29 && rr < 3.53) {
            const rr1 = Math.sqrt(rr)
            shadow =
              1 -
              clamp((rr1 - 1.14) * 6, 0, 1) *
                clamp((1.88 - rr1) * 5, 0, 1) *
                (0.35 + 0.22 * Math.sin(rr1 * 56) ** 2)
          }
        }
      }
      const reflect = 1 - z,
        rim = reflect ** 4,
        edge = reflect ** 9
      const bright = day ** 0.78 * shadow
      gain[i] = moon
        ? 0.046 + Math.max(dot, 0) ** 0.7 * 1.14
        : 0.043 + bright * (lava ? 1.35 : 1.09) + reflect * 0.06
      const air = moon
        ? 0
        : (rim * 105 + edge * 118 + reflect ** 1.8 * 38 + bright * 10) * (0.095 + day * 0.96)
      const spec = moon ? 0 : Math.max(0, x * -0.33 + y * -0.52 + z * 0.788) ** 24 * 32
      const shine = edge * day * (moon ? 24 : 150)
      const night = (1 - day) * (moon ? 1.5 : 3.7),
        grain = (random() - 0.5) * 2.5
      haze[o] = red ** 1.7 * air + spec * 0.98 + shine + night + grain
      haze[o + 1] = green ** 1.6 * air + spec + shine + night * 1.52 + grain
      haze[o + 2] = blue ** 1.1 * air + spec + shine + night * 3.1 + grain
      frame.data[o + 3] = clamp(0.5 + dz * rad * 0.5, 0, 1) * 255
    }
  }
  let previous = -1
  return {
    canvas,
    render(rotation: number) {
      const shift = Math.round(rotation * map.width) & mask
      if (shift === previous) return canvas
      previous = shift
      const out = frame.data,
        input = map.data
      for (let row = 0; row < size; row++) {
        const to = spans[row * 2 + 1]
        for (let i = spans[row * 2]; i < to; i++) {
          const p = uv[i],
            j = ((p & ~mask) | ((p + shift) & mask)) * 4
          const k = i * 4
          const lum = lava ? Math.max(gain[i], Math.max(0, input[j] - 85) * 0.0055) : gain[i]
          out[k] = input[j] * lum + haze[k]
          out[k + 1] = input[j + 1] * lum + haze[k + 1]
          out[k + 2] = input[j + 2] * lum + haze[k + 2]
        }
      }
      ctx.putImageData(frame, 0, 0)
      return canvas
    },
  }
}

export function ringLayer(radius: number, planet: Planet) {
  const { openness: q, style, seed } = attributes(planet)
  const r = Math.ceil(radius),
    width = Math.ceil(r * 2.35),
    height = Math.ceil(width * q)
  const canvas = makeCanvas(width * 2, height * 2),
    ctx = context(canvas)
  const frame = ctx.createImageData(canvas.width, canvas.height)
  const [red, green, blue] = lightColor(style.ring)
  const rand = prng(seed),
    edge = Math.sqrt(1 - q * q)
  const details = 4096
  const bands = Float32Array.from({ length: details }, (_, i) => {
    const d = (i / details) * 2.36
    const dust = rand() ** 2
    const main = 0.36 + 0.33 * dust + 0.26 * Math.sin(294 * d) ** 2 + 0.15 * Math.sin(446 * d)
    const zone =
      d < 1.13
        ? 0
        : d < 1.32
          ? 0.1 * ((d - 1.13) / 0.19) ** 2
          : d < 1.55
            ? 0.63
            : d < 1.57
              ? 0.11
              : d < 1.628
                ? 0.97
                : d < 1.68
                  ? 0.05
                  : d < 1.84
                    ? 0.67
                    : d < 1.855
                      ? 0.14
                      : d < 1.92
                        ? 0.42
                        : d < 2.01
                          ? 0.06
                          : 0.018
    const lines =
      Math.exp(-(((d - 1.34) / 0.005) ** 2)) * 0.64 +
      Math.exp(-(((d - 1.685) / 0.011) ** 2)) * 0.45 +
      Math.exp(-(((d - 1.925) / 0.006) ** 2)) * 0.5 +
      Math.exp(-(((d - 2.11) / 0.005) ** 2)) * 0.22
    return Math.max(0, zone * main + lines)
  })
  // Average the bands over the projected pixel rather than sampling a single
  // grain. In particular this keeps narrow, edge-on rings from shimmering.
  const total = new Float32Array(details + 1)
  for (let i = 0; i < details; i++) total[i + 1] = total[i] + bands[i]
  for (let j = 0; j < height * 2; j++) {
    const y = (j + 0.5 - height) / r,
      z = (y / q) * edge
    for (let i = 0; i < width * 2; i++) {
      const x = (i + 0.5 - width) / r,
        rr = x * x + y * y + z * z
      if (rr > 5.5 || rr < 1.26) continue
      const d = Math.sqrt(rr),
        offset = (j * width * 2 + i) * 4
      const dot = x * lx + y * ly + z * lz
      const shadow = dot < 0 ? clamp((rr - dot * dot - 0.88) * 4.4, 0.1, 1) : 1
      const center = Math.floor((d / 2.36) * details)
      const half = Math.ceil(((1 + Math.abs(z) / q / d) * details) / (r * 7))
      const a = Math.max(0, center - half),
        b = Math.min(details, center + half)
      let weight = (0.82 * (total[b] - total[a])) / (b - a) + 0.18 * bands[center]
      const tint = clamp(0.47 - 0.47 * x + 0.13 * Math.sin(d * 96), 0.08, 1)
      const value = shadow * (0.82 + 0.26 * tint + 0.115 * rand())
      const grain = rand() ** 8
      weight *= 0.91 + rand() * 0.18
      if (d > 1.87 || d < 1.3) weight += grain ** 3 * 0.115
      frame.data[offset] = 255 * (red * tint + 0.73 * (1 - tint)) * value
      frame.data[offset + 1] = 255 * (green * tint + 0.85 * (1 - tint)) * value
      frame.data[offset + 2] = 255 * (blue * tint + 1.05 * (1 - tint)) * value
      frame.data[offset + 3] = weight * 255
    }
  }
  ctx.putImageData(frame, 0, 0)
  return { canvas, height, width }
}
