import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { Heart, LoaderCircle, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { radio } from '../audio/Radio'
import type { StationId } from '../stations'

type IconProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  children: ReactNode
  tip?: boolean
}
export function IconButton({ label, children, className = '', tip = true, ...props }: IconProps) {
  return (
    <button
      type="button"
      className={'icon-button ' + className}
      aria-label={label}
      data-tip={tip ? label : undefined}
      {...props}
    >
      {children}
    </button>
  )
}

export function PlayButton({
  status,
  compact = false,
}: {
  status: 'loading' | 'playing' | 'paused'
  compact?: boolean
}) {
  const paused = status === 'paused'
  const loading = status === 'loading'
  return (
    <IconButton
      tip={false}
      label={loading ? '取消加载' : paused ? '播放' : '暂停'}
      className={'play ' + (compact ? 'compact' : '')}
      onClick={radio.toggle}
    >
      {loading ? (
        <LoaderCircle className="spinner" />
      ) : paused ? (
        <Play fill="currentColor" className="play-shape" />
      ) : (
        <Pause fill="currentColor" />
      )}
    </IconButton>
  )
}

export function Favorite({ id, liked }: { id: StationId; liked: boolean }) {
  return (
    <IconButton
      label={liked ? '取消收藏' : '收藏频道'}
      aria-pressed={liked}
      className={'like ' + (liked ? 'is-liked' : '')}
      onClick={() => radio.favorite(id)}
    >
      <Heart fill={liked ? 'currentColor' : 'none'} />
    </IconButton>
  )
}

export function Slider({
  label,
  value,
  set,
}: {
  label: string
  value: number
  set: (value: number) => void
}) {
  return (
    <input
      aria-label={label}
      type="range"
      className="slider"
      min={0}
      max={100}
      step={1}
      value={value}
      aria-valuetext={value + '%'}
      onChange={(e) => set(Number(e.target.value))}
      style={{ '--filled': value + '%' } as CSSProperties}
    />
  )
}
export function Volume({ volume, muted }: { volume: number; muted: boolean }) {
  const silent = muted || volume === 0
  return (
    <div className="volume">
      <IconButton label={silent ? '取消静音' : '静音'} onClick={radio.mute}>
        {silent ? <VolumeX /> : <Volume2 />}
      </IconButton>
      <Slider label="总音量" value={silent ? 0 : volume} set={radio.setVolume} />
    </div>
  )
}

export function Signal({ live = false }: { live?: boolean }) {
  return (
    <span aria-hidden="true" className={'signal ' + (live ? 'live' : '')}>
      {[10, 20, 27, 16, 23, 12, 7].map((h, i) => (
        <i key={i} style={{ height: h + 'px', animationDelay: -0.16 * i + 's' }} />
      ))}
    </span>
  )
}

export function Brand() {
  return (
    <span className="brand" lang="en">
      <svg aria-hidden="true" viewBox="0 0 52 45" width="46" height="42" fill="none">
        <g
          transform="translate(3 1) skewX(-10)"
          stroke="currentColor"
          strokeWidth="5.8"
          strokeLinecap="round"
        >
          <path d="M8 18v9m9-17v24m9-32v39m9-33v23m9-16v10" />
        </g>
      </svg>
      <span>
        LIFANG<span className="fm">FM</span>
      </span>
    </span>
  )
}
