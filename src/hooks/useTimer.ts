import { useEffect, useState } from 'react'
import { radio } from '../audio/Radio'

type TimerState = { minutes: number; end: number | null; remaining: number; pauseAudio: boolean }
export type FocusTimer = ReturnType<typeof useTimer>
const initial: TimerState = { minutes: 25, end: null, remaining: 1500, pauseAudio: true }

export function useTimer() {
  const [timer, set] = useState(initial)
  const active = timer.end !== null
  const started = active || timer.remaining < timer.minutes * 60

  useEffect(() => {
    const deadline = timer.end
    if (deadline === null) return
    function refresh() {
      const seconds = Math.max(0, Math.ceil((deadline! - Date.now()) / 1000))
      if (seconds === 0) {
        clearInterval(tick)
        document.removeEventListener('visibilitychange', refresh)
        if (timer.pauseAudio) radio.pause()
        radio.notify('专注结束，起来走走吧')
        set((s) => ({ ...s, end: null, remaining: s.minutes * 60 }))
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
      set((t) => ({ ...t, minutes, end: null, remaining: minutes * 60 })),
    toggleAudio: () => set((t) => ({ ...t, pauseAudio: !t.pauseAudio })),
    reset: () => set((t) => ({ ...t, end: null, remaining: t.minutes * 60 })),
    toggle: () => {
      if (!active && radio.getSnapshot().status === 'paused') radio.play()
      const now = Date.now()
      set((t) => ({ ...t, end: t.end === null ? now + t.remaining * 1000 : null }))
    },
  }
}
