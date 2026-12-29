import { useSyncExternalStore, type CSSProperties } from 'react'
import {
  AudioLines,
  EyeOff,
  Eye,
  LayoutGrid,
  ListMusic,
  Maximize,
  Minimize,
  Radio as RadioIcon,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Timer,
} from 'lucide-react'
import { radio } from './audio/Radio'
import { stations, clock, thumbnailUrl, coverUrl } from './stations'
import { useControls } from './hooks/useControls'
import { useTimer } from './hooks/useTimer'
import { Landscape } from './components/Landscape'
import { Doodle } from './components/Doodle'
import { Brand, Favorite, IconButton, PlayButton, Signal, Volume } from './components/Common'
import { Waveform } from './components/Waveform'
import { About, Library, MixPanel, Panel, TimerPanel } from './components/Panel'
import { Postcard } from './components/Postcard'

export default function App() {
  const { station, status, prefs, muted, notice } = useSyncExternalStore(
    radio.subscribe,
    radio.getSnapshot,
  )
  const {
    panel,
    setPanel,
    fullscreen,
    canFullscreen,
    toggleFullscreen,
    immersive,
    setImmersive,
    reduced,
    startSwipe,
    endSwipe,
  } = useControls()
  const timer = useTimer()
  const live = status === 'playing'
  const close = () => setPanel(null)
  const [Mode, label] = (
    {
      cycle: [Repeat, '列表循环'],
      repeat: [Repeat1, '单曲循环'],
      shuffle: [Shuffle, '随机播放'],
    } as const
  )[prefs.mode]
  return (
    <main
      data-scene={station.id}
      className={
        'app' + (immersive ? ' immersive' : '') + (reduced || !prefs.motion ? ' still' : '')
      }
      style={
        {
          '--accent': station.tint,
          '--sky': station.sky,
          '--focus': station.focus * 100 + '%',
        } as CSSProperties
      }
      onTouchStart={startSwipe}
      onTouchEnd={endSwipe}
    >
      <Landscape station={station} motion={!reduced && prefs.motion} />
      <div className="interface" inert={immersive}>
        <header className="topbar">
          <button className="brand-button" onClick={() => setPanel('about')}>
            <Brand />
            <span className="sr-only">关于立方电台与快捷键</span>
          </button>
          <nav aria-label="电台工具">
            <button onClick={() => setPanel('library')} aria-label="频道列表" className="tool">
              <LayoutGrid />
              <span>频道</span>
            </button>
            <button onClick={() => setPanel('mixer')} aria-label="氛围混音" className="tool">
              <SlidersHorizontal />
              <span>混音</span>
            </button>
            <button
              onClick={() => setPanel('timer')}
              aria-label={timer.started ? '专注计时 ' + clock(timer.remaining) : '专注计时'}
              className={'tool timer-tool' + (timer.started ? ' running' : '')}
            >
              <Timer />
              <span>{timer.started ? clock(timer.remaining) : '专注'}</span>
            </button>
            <i className="divider" />
            <IconButton className="hide-ui" label="沉浸模式" onClick={() => setImmersive(true)}>
              <EyeOff />
            </IconButton>
            {canFullscreen && (
              <IconButton
                className="full-screen"
                label={fullscreen ? '退出全屏' : '全屏'}
                onClick={toggleFullscreen}
              >
                {fullscreen ? <Minimize /> : <Maximize />}
              </IconButton>
            )}
          </nav>
        </header>
        <section className="feature" aria-label="当前频道">
          <div key={station.id} className="scene-type" aria-live="polite" aria-atomic="true">
            <div className="kicker">
              <RadioIcon size={22} />
              <span>FM {station.frequency}</span>
              <i />
              <span lang="en">{station.genre}</span>
            </div>
            <div className="lettering">
              <h1>
                {station.name.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </h1>
              <Doodle id={station.id} />
              <span lang="en" className="signature">
                {station.english}
              </span>
            </div>
            <p>{station.caption}</p>
          </div>
          <div className="transport" role="group" aria-label="播放控制">
            <IconButton label="上一频道" className="skip" onClick={() => radio.step(-1)}>
              <SkipBack fill="currentColor" />
            </IconButton>
            <PlayButton status={status} />
            <IconButton label="下一频道" className="skip" onClick={() => radio.step(1)}>
              <SkipForward fill="currentColor" />
            </IconButton>
            <i className="divider" />
            <Favorite id={station.id} liked={prefs.favorites.includes(station.id)} />
            <IconButton label="分享明信片" onClick={() => setPanel('share')}>
              <Share2 />
            </IconButton>
          </div>
        </section>

        <div className="scenes" role="group" aria-label="切换场景">
          {stations.map((item) => (
            <button
              key={item.id}
              aria-pressed={item.id === station.id}
              aria-label={'切换到' + item.name}
              onClick={() => radio.select(item)}
              data-tip={item.name}
            >
              <img src={thumbnailUrl(item.id)} alt="" draggable={false} />
              {item.id === station.id && <Signal live={live} />}
            </button>
          ))}
        </div>

        <footer className="player" aria-label="曲目和进度">
          <button className="details" onClick={() => setPanel('library')}>
            <span className={'disc ' + (live ? 'spinning' : '')}>
              <img src={coverUrl(station.id)} alt="" />
            </span>
            <span className="now">
              <strong lang="en">{station.title}</strong>
              <small>
                <AudioLines size={15} /> LIFANG FM
              </small>
            </span>
            <span className="sr-only">查看曲目列表</span>
          </button>
          <Waveform station={station} />
          <div className="settings">
            <IconButton
              label={label + '，切换播放模式'}
              onClick={radio.cycleMode}
              className={prefs.mode === 'cycle' ? '' : 'mode-on'}
            >
              <Mode />
            </IconButton>
            <Volume muted={muted} volume={prefs.volume} />
            <IconButton
              className="list-toggle"
              label="播放列表与收藏"
              onClick={() => setPanel('library')}
            >
              <ListMusic />
            </IconButton>
          </div>
        </footer>
      </div>
      {immersive && (
        <div className="restore">
          {timer.started && (
            <button onClick={() => setPanel('timer')}>{clock(timer.remaining)}</button>
          )}
          <PlayButton status={status} compact />
          <IconButton label="退出沉浸模式" onClick={() => setImmersive(false)}>
            <Eye />
          </IconButton>
        </div>
      )}
      {panel && (
        <Panel name={panel} close={close}>
          {panel === 'library' && <Library close={close} />}
          {panel === 'mixer' && <MixPanel key={station.id} station={station} />}
          {panel === 'timer' && <TimerPanel timer={timer} />}
          {panel === 'share' && <Postcard station={station} />}
          {panel === 'about' && <About reduced={reduced} />}
        </Panel>
      )}
      <div className={'notice ' + (notice ? 'visible' : '')} role="status">
        {notice}
      </div>
    </main>
  )
}
