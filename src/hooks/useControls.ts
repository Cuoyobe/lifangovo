import { useEffect, useState, type TouchEvent } from 'react'
import { radio } from '../audio/Radio'

export type Panel = 'library' | 'mixer' | 'timer' | 'share' | 'about'

export function useControls() {
  const [panel, setPanel] = useState<Panel | null>(null)
  const [immersive, setImmersive] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null)
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const canFullscreen = document.fullscreenEnabled
  function toggleFullscreen() {
    if (!canFullscreen) return
    const update = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    update.catch(() => radio.notify('浏览器无法进入全屏，请使用沉浸模式'))
  }
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const syncScreen = () => setFullscreen(!!document.fullscreenElement)
    const syncMotion = () => setReduced(motion.matches)
    document.addEventListener('fullscreenchange', syncScreen)
    motion.addEventListener('change', syncMotion)
    return () => {
      document.removeEventListener('fullscreenchange', syncScreen)
      motion.removeEventListener('change', syncMotion)
    }
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        panel
      )
        return
      const target = e.target
      const code = e.key.toLowerCase()
      if (code === 'escape') {
        setImmersive(false)
        return
      }
      if (target instanceof HTMLElement) {
        if (target.closest('textarea,select,input:not([type="range"]),[contenteditable]')) return
        if (target.matches('input[type="range"]') && code.startsWith('arrow')) return
        if (code === ' ' && target.closest('button:focus-visible,a:focus-visible')) return
      }
      if (code === ' ') {
        e.preventDefault()
        radio.toggle()
      }
      if (code === 'arrowleft' || code === 'arrowright') {
        e.preventDefault()
        radio.step(code === 'arrowright' ? 1 : -1)
      }
      if (code === 'm') radio.mute()
      if (code === 'l') radio.favorite(radio.getSnapshot().station.id)
      if (code === 'h') setImmersive((h) => !h)
      if (code === 't') setPanel('timer')
      if (code === 's') setPanel('mixer')
      if (code === '?') setPanel('about')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [panel])
  const startSwipe = (event: TouchEvent) => {
    if (
      panel ||
      event.touches.length !== 1 ||
      (event.target as HTMLElement).closest('button,input,a,dialog')
    ) {
      setOrigin(null)
      return
    }
    const { clientX: x, clientY: y } = event.touches[0]
    setOrigin({ x, y })
  }
  const endSwipe = (event: TouchEvent) => {
    if (!origin || !event.changedTouches.length || panel) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - origin.x
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(touch.clientY - origin.y) * 1.6)
      radio.step(dx < 0 ? 1 : -1)
    setOrigin(null)
  }
  return {
    panel,
    setPanel,
    immersive,
    setImmersive,
    fullscreen,
    toggleFullscreen,
    canFullscreen,
    reduced,
    startSwipe,
    endSwipe,
  }
}
