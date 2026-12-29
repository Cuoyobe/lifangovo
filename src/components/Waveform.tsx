import { useState, useSyncExternalStore, type CSSProperties } from 'react'
import { radio } from '../audio/Radio'
import waves from '../audio/waveforms.json'
import { clock, type Station } from '../stations'

export function Waveform({ station }: { station: Station }) {
  const seconds = useSyncExternalStore(radio.subscribeTime, radio.getTime)
  const percent = (100 * seconds) / station.duration
  const [hover, setHover] = useState<number | null>(null)
  const values = waves[station.id]
  return (
    <div className="timeline">
      <time>{clock(seconds)}</time>
      <div className="scrubber" style={{ '--played': percent + '%' } as CSSProperties}>
        <div className="wave" aria-hidden="true">
          {values.map((v, i) => (
            <i
              key={i}
              style={{
                height: Math.max(6, Math.pow(v / 100, 1.9) * 100) + '%',
                backgroundColor: (i / values.length) * 100 < percent ? 'var(--accent)' : undefined,
              }}
            />
          ))}
        </div>
        <div className="playhead" />
        {hover !== null && (
          <span className="timestamp" style={{ left: hover * 100 + '%' }}>
            {clock(hover * station.duration)}
          </span>
        )}
        <input
          type="range"
          min="0"
          max={station.duration}
          step=".1"
          aria-label="播放进度"
          value={seconds}
          aria-valuetext={clock(seconds) + ' / ' + clock(station.duration)}
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            if (event.pointerType === 'mouse')
              setHover(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)))
          }}
          onPointerLeave={() => setHover(null)}
          onChange={(e) => radio.seek(Number(e.target.value))}
        />
      </div>
      <time>{clock(station.duration)}</time>
    </div>
  )
}
