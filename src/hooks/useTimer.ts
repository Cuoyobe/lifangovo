import { useEffect, useState } from 'react'
import { radio } from '../audio/Radio'

type TimerState = {
  minutes: number
  end: number | null
  remaining: number
  pauseAudio: boolean
  pausedMs: number | null
}
export type FocusTimer = ReturnType<typeof useTimer>
const initial: TimerState = {
  minutes: 25,
  end: null,
  remaining: 1500,
  pauseAudio: true,
  pausedMs: null,
}

export function useTimer() {
  const [timer, set] = useState(initial)
  const active = timer.end !== null
  const started = active || timer.pausedMs !== null

  useEffect(() => {
    const deadline = timer.end
    if (deadline === null) return
    const refresh = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      if (seconds === 0) {
        clearInterval(tick)
        document.removeEventListener('visibilitychange', refresh)
        if (timer.pauseAudio) radio.pause()
        radio.notify('专注结束，起来走走吧')
        set((s) => ({ ...s, end: null, remaining: s.minutes * 60, pausedMs: null }))
      } else set((s) => (s.remaining === seconds ? s : { ...s, remaining: seconds }))
    }
    const tick = window.setInterval(refresh, 250)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(tick)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [timer.end, timer.pauseAudio])

  return {
    ...timer,
    active,
    started,
    setMinutes: (minutes: number) =>
      set((t) => ({ ...t, minutes, end: null, remaining: minutes * 60, pausedMs: null })),
    toggleAudio: () => set((t) => ({ ...t, pauseAudio: !t.pauseAudio })),
    reset: () => set((t) => ({ ...t, end: null, remaining: t.minutes * 60, pausedMs: null })),
    toggle: () => {
      if (!active && radio.getSnapshot().status === 'paused') radio.play()
      const now = Date.now()
      set((t) => {
        if (t.end === null)
          return { ...t, end: now + (t.pausedMs ?? t.minutes * 60000), pausedMs: null }
        const pausedMs = Math.max(1, t.end - now)
        return { ...t, end: null, pausedMs, remaining: Math.ceil(pausedMs / 1000) }
      })
    },
  }
}
