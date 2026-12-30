import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Hand, ZoomIn, ZoomOut } from 'lucide-react'
import { context, makeCanvas } from './surface'
import { type Body, type Position, paint, prepare, stars, glow, Camera } from './renderer'
import { clamp, describe, type System } from './worlds'
import { type Spectrum, Stardust } from './light'

interface Props {
  system: System
  camera: Camera
  select: (which: number) => void
  active: number
  power: Spectrum
  still: boolean
  immersive: boolean
}

export function Stage({ system, camera, select, active, power, still, immersive }: Props) {
  const viewport = useRef<HTMLCanvasElement>(null)
  const anchor = useRef<HTMLButtonElement>(null)
  const motion = useRef({
    drag: false,
    speed: 0,
    active: 0,
    lastX: 0,
    lastY: 0,
    moved: 0,
    pointerId: -1,
  })
  const frame = useRef({ dirty: true, paused: still, zoom: 1 })
  const [enlarged, setEnlarged] = useState(false)
  const [loaded, setLoaded] = useState<System>()
  const [failure, setFailure] = useState(false)
  const [retry, setRetry] = useState(0)
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    frame.current.paused = still
    frame.current.zoom = enlarged ? 1.32 : 1
    frame.current.dirty = true
  }, [still, enlarged, immersive])

  useEffect(() => {
    const canvas = viewport.current!,
      box = anchor.current!,
      ctx = context(canvas)
    const state = frame.current,
      controls = motion.current
    const particles = new Stardust()
    const task = new AbortController()
    function follow(e: PointerEvent) {
      if (!state.paused) particles.sample(e)
    }
    function burst(e: PointerEvent) {
      if (!state.paused) particles.sample(e, true)
    }
    window.addEventListener('pointermove', follow)
    window.addEventListener('pointerdown', burst)
    let raf = 0,
      start = 0,
      previous = 0,
      request = 0,
      zoom = state.zoom
    let bodies: Body[] = [],
      positions: Position[] = []
    let targetRadius = 0,
      width = 0,
      height = 0,
      timer = 0,
      first = true,
      stopped = false
    const layout = () => {
      const view = canvas.getBoundingClientRect(),
        bounds = box.getBoundingClientRect()
      if (!view.width || !bounds.width) return
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(1690000 / (view.width * view.height)),
      )
      width = Math.round(view.width * ratio)
      height = Math.round(view.height * ratio)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      const x = (bounds.x - view.x + bounds.width / 2) * ratio,
        y = (bounds.y - view.y + bounds.height / 2) * ratio
      const r = bounds.width * 0.5 * ratio
      const small = r * 0.656
      positions =
        system.length === 1
          ? [{ x, y, r }]
          : [
              { x: x + small * 0.77, y: y - small * 0.69, r: small * 0.945 },
              { x: x - small * 0.77, y: y + small * 0.69, r: small },
            ]
      state.dirty = true
      const desired = Math.round(positions[0].r)
      if (Math.abs(targetRadius - desired) < Math.max(5, desired * 0.09)) return
      targetRadius = desired
      window.clearTimeout(timer)
      const id = ++request
      const setup = async () => {
        try {
          const fresh = await prepare(system, positions, false, task.signal)
          if (stopped || id !== request) return
          bodies = fresh
          if (first) {
            first = false
            start = performance.now()
            controls.speed = 0
          }
          setLoaded(system)
          setFailure(false)
          state.dirty = true
        } catch {
          if (!stopped && id === request) setFailure(true)
        }
      }
      if (first) void setup()
      else timer = window.setTimeout(setup, 160)
    }
    const observe = new ResizeObserver(layout)
    observe.observe(canvas)
    observe.observe(box)
    layout()
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      const paused = state.paused,
        drag = controls.drag
      const delta = Math.max(0, now - previous)
      const changed = Math.abs(zoom - state.zoom) > 0.001
      if (!state.dirty && ((paused && !changed) || delta < (drag || changed ? 14 : 32))) return
      previous = now
      if (!bodies.length) return
      state.dirty = false
      const dt = Math.min(0.05, delta / 1000)
      const cam = camera
      if (!paused) {
        cam.tick(dt)
        if (!drag && Math.abs(controls.speed) > 0.00001) {
          cam.rotate(controls.active, controls.speed * dt, 0)
          controls.speed *= Math.exp(-dt * 4.15)
        }
      }
      zoom = paused ? state.zoom : zoom + (state.zoom - zoom) * (1 - Math.exp(-dt * 10))
      const p = paused ? 1 : clamp((now - start) / 840, 0, 1)
      const burst = (1 - p) ** 3
      const energy = paused ? 0 : power.level
      const scale = zoom * (1 + 0.19 * burst + 0.022 * energy)
      ctx.clearRect(0, 0, width, height)
      stars(ctx, width, height, cam.time, burst, positions[0])
      ctx.globalAlpha = 1 - 0.84 * burst
      const poses =
        p >= 1
          ? cam.poses
          : cam.poses.map((o) => ({ turn: o.turn + burst * 0.095, tilt: o.tilt + burst * 0.18 }))
      const targets = positions.map((pos) => ({ ...pos, r: pos.r * scale }))
      paint(ctx, bodies, targets, poses, cam.time, energy)
      ctx.globalAlpha = 1
      if (!paused) {
        targets.forEach((p, i) => power.draw(ctx, p, cam.time, describe(system[i]!.kind).color))
        particles.draw(ctx, now)
      }
      if (energy > 0.12)
        glow(
          ctx,
          targets[0].x,
          targets[0].y,
          targets[0].r * 1.8,
          describe(system[0].kind).color,
          energy * 0.06,
        )
    }
    raf = requestAnimationFrame(draw)
    return () => {
      stopped = true
      task.abort()
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerdown', burst)
      cancelAnimationFrame(raf)
      observe.disconnect()
      window.clearTimeout(timer)
    }
  }, [camera, system, power, retry])

  function begin(e: ReactPointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || motion.current.drag) return
    const bounds = e.currentTarget.getBoundingClientRect()
    const which = system.length === 1 ? 0 : Number(e.clientX - bounds.x < e.clientY - bounds.y)
    e.currentTarget.setPointerCapture(e.pointerId)
    motion.current = {
      active: which,
      drag: true,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: 0,
      speed: 0,
      pointerId: e.pointerId,
    }
    select(which)
  }
  function move(e: ReactPointerEvent<HTMLButtonElement>) {
    const s = motion.current
    if (!s.drag || s.pointerId !== e.pointerId) return
    const dx = e.clientX - s.lastX,
      dy = e.clientY - s.lastY
    s.moved += Math.abs(dx) + Math.abs(dy)
    if (s.moved > 5) {
      const diameter = e.currentTarget.offsetWidth * (system.length === 1 ? 1 : 0.66)
      camera.rotate(s.active, (-dx / diameter) * 0.41, (dy / diameter) * 1.9)
      s.speed = clamp((-dx / diameter) * 17, -0.55, 0.55)
      frame.current.dirty = true
      setTouched(true)
    }
    s.lastX = e.clientX
    s.lastY = e.clientY
  }
  const style = describe(system[active]?.kind ?? system[0].kind)
  return (
    <>
      <canvas
        className="space-viewport"
        ref={viewport}
        aria-hidden="true"
        data-loaded={loaded === system}
      />
      <section className="orbit-stage" aria-label="星球预览">
        <button
          type="button"
          className="globe-target"
          ref={anchor}
          aria-label={enlarged ? '缩小星球' : '放大星球'}
          aria-pressed={enlarged}
          onPointerDown={begin}
          onPointerMove={move}
          onLostPointerCapture={() => {
            motion.current.drag = false
          }}
          onClick={(e) => {
            if (e.detail === 0 || motion.current.moved < 6) setEnlarged((v) => !v)
            setTouched(true)
          }}
          onKeyDown={(e) => {
            const dir = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].indexOf(e.key)
            if (dir < 0) return
            e.preventDefault()
            if (dir % 2) camera.rotate(active, 0, (dir - 2) * 0.12)
            else camera.rotate(active, -(dir - 1) * 0.04, 0)
            frame.current.dirty = true
            setTouched(true)
          }}
        >
          {loaded !== system && !failure && <span className="summoning" />}
          {!immersive && <span className="zoom-icon">{enlarged ? <ZoomOut /> : <ZoomIn />}</span>}
        </button>
        {!immersive && !enlarged && system.length === 1 && (
          <div className="specimen" aria-hidden="true">
            <svg viewBox="0 0 92 48" fill="none">
              <path d="M5 5 L46 44 H92" />
              <circle cx="5" cy="5" r="4" />
            </svg>
            <div>
              <b>{system[active]?.name || style.name}</b>
              <span>{style.en}</span>
            </div>
          </div>
        )}
        {!immersive && !touched && (
          <span className="drag-tip">
            <Hand size={15} /> 拖动旋转 · 点击缩放
          </span>
        )}
        {failure && (
          <button
            className="retry"
            onClick={() => {
              setFailure(false)
              setRetry((v) => v + 1)
            }}
          >
            星球加载失败，点击重试
          </button>
        )}
      </section>
    </>
  )
}

export function Mini({ system, size = 160 }: { system: System; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let stopped = false
    const canvas = ref.current!,
      ctx = context(canvas),
      r = size * 0.238
    const points =
      system.length === 1
        ? [{ x: size / 2, y: size / 2, r: size * (size < 300 ? 0.36 : 0.3) }]
        : [
            { x: size * 0.64, y: size * 0.34, r: r * 0.87 },
            { x: size * 0.36, y: size * 0.63, r },
          ]
    const task = new AbortController()
    function draw() {
      void prepare(system, points, size < 300, task.signal)
        .then((bodies) => {
          if (stopped) return
          const buffer = makeCanvas(size)
          paint(context(buffer), bodies, points, new Camera().poses, 0)
          ctx.clearRect(0, 0, size, size)
          ctx.drawImage(buffer, 0, 0)
        })
        .catch(() => {
          if (!stopped) ctx.clearRect(0, 0, size, size)
        })
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        draw()
      }
    })
    observer.observe(canvas)
    return () => {
      stopped = true
      observer.disconnect()
      task.abort()
    }
  }, [size, system])
  return <canvas ref={ref} width={size} height={size} aria-hidden="true" />
}
