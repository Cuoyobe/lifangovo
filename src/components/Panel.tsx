import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  CloudRain,
  Flame,
  Headphones,
  Heart,
  Keyboard,
  Music2,
  Pause,
  Play,
  RotateCcw,
  TrainFront,
  Waves,
  X,
} from 'lucide-react'
import { radio } from '../audio/Radio'
import { clock, layers, stations, thumbnailUrl, type Mix, type Station } from '../stations'
import type { FocusTimer } from '../hooks/useTimer'
import type { Panel as PanelName } from '../hooks/useControls'
import { Favorite, IconButton, Slider, Volume, Signal } from './Common'

const names: Record<PanelName, string> = {
  library: '电台频道',
  mixer: '氛围混音',
  timer: '专注计时',
  share: '声音明信片',
  about: '关于立方电台',
}
export function Panel({
  name,
  close,
  children,
}: {
  name: PanelName
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className={'panel panel-' + name}
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section>
        <div className="panel-heading">
          <h2 id="dialog-title">{names[name]}</h2>
          <IconButton onClick={close} label="关闭" tip={false}>
            <X />
          </IconButton>
        </div>
        {children}
      </section>
    </dialog>
  )
}

export function Library({ close }: { close: () => void }) {
  const { station, prefs, status } = radio.getSnapshot()
  const [saved, setSaved] = useState(false)
  const list = stations.filter((s) => !saved || prefs.favorites.includes(s.id))
  return (
    <>
      <div className="tabs">
        <button aria-pressed={!saved} onClick={() => setSaved(false)}>
          全部频道
        </button>
        <button aria-pressed={saved} onClick={() => setSaved(true)}>
          我的收藏 <span>{prefs.favorites.length}</span>
        </button>
      </div>
      {list.length === 0 ? (
        <div className="empty">
          <Heart size="32" />
          <h3>还没有收藏</h3>
          <p>点亮喜欢的频道旁的小心心，下次就在这里见。</p>
          <button className="small-btn" onClick={() => setSaved(false)}>
            浏览频道
          </button>
        </div>
      ) : (
        <div className="library-list">
          {list.map((s) => (
            <div key={s.id} className={'station-card ' + (station.id === s.id ? 'selected' : '')}>
              <button
                className="station-select"
                onClick={() => {
                  radio.select(s, true)
                  close()
                }}
              >
                <span className="station-thumb">
                  <img src={thumbnailUrl(s.id)} alt="" />
                  {station.id === s.id && status === 'playing' ? (
                    <Signal live />
                  ) : (
                    <Play className="station-play" size={22} fill="currentColor" />
                  )}
                </span>
                <span className="station-label">
                  <strong>
                    <span className="sr-only">收听</span>
                    {s.name}
                  </strong>
                  <small>
                    {s.genre} <span>/</span> {clock(s.duration)}
                  </small>
                </span>
              </button>
              <Favorite id={s.id} liked={prefs.favorites.includes(s.id)} />
            </div>
          ))}
        </div>
      )}
    </>
  )
}

const tracks = {
  music: ['主旋律', Music2],
  surf: ['海浪', Waves],
  shower: ['雨声', CloudRain],
  fire: ['壁炉', Flame],
  rails: ['列车', TrainFront],
} as const
export function MixPanel({ station }: { station: Station }) {
  const { prefs, muted, status } = radio.getSnapshot()
  const mix = prefs.mixes[station.id]
  const memory = useRef<Partial<Mix>>({})
  const change = (name: keyof Mix, v: number) => {
    if (mix[name] > 0) memory.current[name] = mix[name]
    radio.setMix({ ...mix, [name]: v })
  }
  return (
    <>
      <div className="mixer-info">
        <span>
          <Headphones size={16} />
          {station.name}
        </span>
        <button className="reset-mix" onClick={() => radio.setMix({ ...station.mix })}>
          <RotateCcw size={15} />
          恢复默认
        </button>
      </div>
      <div className="tracks">
        {(['music', ...layers] as const).map((name) => {
          const [label, Icon] = tracks[name]
          const value = mix[name]
          return (
            <div className="track-line" key={name}>
              <button
                aria-label={(value ? '关闭' : '开启') + label}
                className={value ? 'on' : ''}
                onClick={() =>
                  change(name, value ? 0 : memory.current[name] || station.mix[name] || 40)
                }
              >
                <Icon size={20} />
                {label}
              </button>
              <Slider label={label + '音量'} value={value} set={(v) => change(name, v)} />
              <output>{value}</output>
            </div>
          )
        })}
      </div>
      <div className="mix-footer">
        <Volume volume={prefs.volume} muted={muted} />
        <button className="small-btn primary" onClick={radio.toggle}>
          {status === 'paused' ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
          {status === 'paused' ? '播放' : '暂停'}
        </button>
      </div>
      <p className="hint">混音会按频道保存在此浏览器。</p>
    </>
  )
}

export function TimerPanel({ timer }: { timer: FocusTimer }) {
  const {
    active,
    started,
    minutes,
    remaining,
    pauseAudio,
    toggleAudio,
    reset,
    toggle,
    setMinutes,
  } = timer
  const [custom, showCustom] = useState(![15, 25, 45, 60].includes(minutes))
  const [input, setInput] = useState(String(minutes))
  const valid =
    !custom || (/^[0-9]{1,3}$/.test(input) && Number(input) >= 1 && Number(input) <= 180)
  const progress = remaining / (minutes * 60)
  return (
    <>
      <div className="timer-dial">
        <svg viewBox="0 0 240 240" aria-hidden="true" fill="none">
          <circle cx="120" cy="120" r="108" opacity=".1" stroke="white" strokeWidth="4" />
          <circle
            cx="120"
            cy="120"
            r="108"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={progress * 678.58 + ' 680'}
            transform="rotate(-90 120 120)"
          />
          <circle
            cx="120"
            cy="120"
            r="96"
            stroke="#fff"
            opacity=".45"
            strokeWidth="5"
            strokeDasharray="1 9.053"
          />
        </svg>
        <strong role="timer">{clock(remaining)}</strong>
        <span>{active ? '专注中' : started ? '已暂停' : '准备专注'}</span>
      </div>
      {!started && (
        <>
          <div className="durations">
            {[15, 25, 45, 60].map((n) => (
              <button
                key={n}
                aria-pressed={n === minutes && !custom}
                onClick={() => {
                  showCustom(false)
                  setMinutes(n)
                }}
              >
                {n} 分
              </button>
            ))}
            <button
              aria-pressed={custom}
              onClick={() => {
                showCustom(true)
                setInput(String(minutes))
              }}
            >
              自定义
            </button>
          </div>
          {custom && (
            <label className="custom-time">
              专注时长{' '}
              <input
                type="number"
                min={1}
                max={180}
                step="1"
                inputMode="numeric"
                value={input}
                onChange={(e) => {
                  const v = e.target.value
                  setInput(v)
                  if (/^\d{1,3}$/.test(v) && +v > 0 && +v <= 180) setMinutes(+v)
                }}
              />{' '}
              分钟 <small>{!valid ? '请输入 1–180' : ''}</small>
            </label>
          )}
        </>
      )}
      <button
        className="timer-setting"
        role="switch"
        aria-checked={pauseAudio}
        onClick={toggleAudio}
      >
        <span className={'check ' + (pauseAudio ? 'checked' : '')}>
          {pauseAudio && <Check size={13} strokeWidth={3} />}
        </span>
        结束时暂停音乐和环境声
      </button>
      <div className="timer-actions">
        {started && (
          <button className="small-btn" onClick={reset}>
            <RotateCcw />
            重置
          </button>
        )}
        <button className="small-btn primary" disabled={!valid} onClick={toggle}>
          {active ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          {active ? '暂停计时' : started ? '继续专注' : '开始专注'}
        </button>
      </div>
    </>
  )
}

export function About({ reduced }: { reduced: boolean }) {
  const { motion } = radio.getSnapshot().prefs
  return (
    <div className="about">
      <p>
        从海岸到星河，五段旅程各有一首配乐。点开混音，给喜欢的旋律添一点雨声，或只听远处的海浪。
      </p>
      <button
        className="timer-setting"
        disabled={reduced}
        role="switch"
        aria-checked={motion && !reduced}
        onClick={radio.toggleMotion}
      >
        <span className={'check ' + (motion && !reduced ? 'checked' : '')}>
          {motion && !reduced && <Check size={13} />}
        </span>
        {reduced ? '已跟随系统减少动态效果' : '场景动态效果'}
      </button>
      <h3>
        <Keyboard size={20} />
        快捷键
      </h3>
      <dl>
        {[
          ['播放或暂停', 'Space'],
          ['上一个或下一个频道', '←  →'],
          ['静音', 'M'],
          ['收藏频道', 'L'],
          ['氛围混音', 'S'],
          ['专注计时', 'T'],
          ['沉浸模式', 'H'],
          ['关闭面板', 'Esc'],
        ].map(([label, k]) => (
          <div key={k}>
            <dt>{label}</dt>
            <dd>
              <kbd>{k}</kbd>
            </dd>
          </div>
        ))}
      </dl>
      <p className="hint">插画、配乐及环境声由 AI 辅助创作。频道频率为虚构设定。</p>
      <a href="/">去创造我的星球 ↗</a>
      <a href="https://github.com/Cuoyobe/lifangovo" target="_blank" rel="noopener noreferrer">
        在 GitHub 上查看项目 ↗
      </a>
    </div>
  )
}
