import {
  adjacent,
  initialStation,
  restorePreferences,
  savePreferences,
  type Preferences,
} from '../preferences'
import { coverUrl, type Station, type StationId, type Mix } from '../stations'
import { Mixer, ElementMixer } from './Mixer'

type Playback = 'paused' | 'loading' | 'playing'
type Snapshot = {
  station: Station
  status: Playback
  prefs: Preferences
  muted: boolean
  notice: string
}
type Listener = () => void

export class Radio {
  private state: Snapshot = {
    station: initialStation(location.hash),
    status: 'paused',
    prefs: restorePreferences(),
    muted: false,
    notice: '',
  }
  private listeners = new Set<Listener>()
  private ticks = new Set<Listener>()
  private audio = new Audio()
  private mixer?: Mixer | ElementMixer
  private position = 0
  private current?: StationId
  private attempt = 0
  private noticeTimer?: number
  private shuffleHistory: Station[] = []
  private storageWarning = false

  constructor() {
    this.audio.preload = 'none'
    this.audio.addEventListener('timeupdate', () => {
      if (this.current === this.state.station.id && this.audio.readyState > 0)
        this.tick(this.audio.currentTime)
    })
    this.audio.addEventListener('loadedmetadata', () => {
      if (this.current === this.state.station.id && this.position > 0)
        this.audio.currentTime = this.position
    })
    this.audio.addEventListener('ended', () => {
      if (!this.audio.ended || this.state.status === 'paused') return
      if (this.state.prefs.mode === 'repeat') {
        this.seek(0)
        this.play()
      } else this.step(1)
    })
    this.audio.addEventListener('pause', () => {
      if (this.audio.paused && !this.audio.ended && this.state.status === 'playing') this.pause()
    })
    this.audio.addEventListener('error', () => {
      if (
        this.audio.error &&
        this.current === this.state.station.id &&
        this.state.status !== 'paused'
      ) {
        this.pause()
        this.notify('音乐暂时无法播放，请检查网络后重试')
      }
    })
    window.addEventListener('hashchange', this.route)
    this.setMetadata()
  }

  subscribe = (callback: Listener) => {
    this.listeners.add(callback)
    return () => {
      this.listeners.delete(callback)
    }
  }
  subscribeTime = (callback: Listener) => {
    this.ticks.add(callback)
    return () => {
      this.ticks.delete(callback)
    }
  }
  getSnapshot = () => this.state
  getTime = () => this.position

  private tick(seconds: number) {
    this.position = seconds
    this.ticks.forEach((fn) => fn())
  }
  private update(change: Partial<Snapshot>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((fn) => fn())
  }

  notify = (message: string) => {
    window.clearTimeout(this.noticeTimer)
    this.update({ notice: message })
    this.noticeTimer = window.setTimeout(() => this.update({ notice: '' }), 2400)
  }
  private changePrefs(change: Partial<Preferences>) {
    const prefs = { ...this.state.prefs, ...change }
    this.update({ prefs })
    if (!savePreferences(prefs) && !this.storageWarning) {
      this.storageWarning = true
      this.notify('浏览器限制了存储，设置只在本次打开时有效')
    }
  }
  private levels() {
    const { status, prefs, station, muted } = this.state
    const mix = prefs.mixes[station.id]
    const volume = muted ? 0 : prefs.volume
    const active =
      status === 'playing' || (status === 'loading' && this.mixer instanceof ElementMixer)
    this.mixer?.setMix(mix, volume, active)
  }
  setVolume = (volume: number) => {
    this.update({ muted: false })
    this.changePrefs({ volume: Math.min(100, Math.max(0, volume)) })
    this.levels()
  }
  mute = () => {
    if (!this.state.prefs.volume) this.setVolume(60)
    else {
      this.update({ muted: !this.state.muted })
      this.levels()
    }
  }
  setMix = (mix: Mix) => {
    const { prefs, station } = this.state
    this.changePrefs({ mixes: { ...prefs.mixes, [station.id]: mix } })
    this.levels()
  }
  favorite = (id: StationId) => {
    const favorites = this.state.prefs.favorites
    const remove = favorites.includes(id)
    this.changePrefs({ favorites: remove ? favorites.filter((f) => f !== id) : [...favorites, id] })
    if (!this.storageWarning) this.notify(remove ? '已取消收藏' : '已加入我的收藏')
  }
  cycleMode = () => {
    const mode = ({ cycle: 'repeat', repeat: 'shuffle', shuffle: 'cycle' } as const)[
      this.state.prefs.mode
    ]
    this.shuffleHistory = []
    this.changePrefs({ mode })
    this.notify({ cycle: '列表循环', repeat: '单曲循环', shuffle: '随机播放' }[mode])
  }
  toggleMotion = () => this.changePrefs({ motion: !this.state.prefs.motion })
  play = () => {
    if (this.state.status === 'loading' || !this.audio.paused) return
    const ticket = ++this.attempt
    const { station } = this.state
    if (this.current !== station.id || this.audio.error) {
      this.current = station.id
      this.audio.src = '/audio/' + station.id + '.mp3'
    }
    if (!this.mixer) {
      const onError = () => this.notify('一条环境声加载失败，请重新打开该声道')
      try {
        this.mixer = window.AudioContext
          ? new Mixer(this.audio, onError)
          : new ElementMixer(this.audio, onError)
      } catch {
        this.mixer = new ElementMixer(this.audio, onError)
      }
    }
    this.update({ status: 'loading' })
    this.levels()
    const resume = this.mixer instanceof Mixer ? this.mixer.context.resume() : undefined
    // Start inside the original gesture so mobile browsers allow audio.
    void Promise.all([this.audio.play(), resume])
      .then(() => {
        if (this.attempt !== ticket) return
        this.update({ status: 'playing' })
        this.levels()
        this.setMetadata()
      })
      .catch(() => {
        if (this.attempt !== ticket) return
        this.pause()
        this.notify('音乐暂时无法播放，请检查网络后重试')
      })
  }
  pause = () => {
    this.attempt++
    this.audio.pause()
    this.update({ status: 'paused' })
    this.levels()
    this.setMetadata()
  }
  toggle = () => {
    if (this.state.status === 'paused') this.play()
    else this.pause()
  }
  seek = (value: number) => {
    const seconds = Math.max(0, Math.min(value, this.state.station.duration - 0.05))
    this.tick(seconds)
    if (this.current === this.state.station.id && this.audio.readyState > 0)
      this.audio.currentTime = seconds
  }
  private route = () => this.select(initialStation(location.hash))
  select = (station: Station, autoplay = this.state.status !== 'paused') => {
    if (station.id === this.state.station.id) {
      if (autoplay && this.state.status === 'paused') this.play()
      return
    }
    this.attempt++
    this.current = undefined
    this.audio.pause()
    this.audio.removeAttribute('src')
    this.audio.load()
    this.tick(0)
    this.update({ station, status: 'paused' })
    history.replaceState(null, '', '#' + station.id)
    this.levels()
    this.setMetadata()
    if (autoplay) this.play()
  }
  step = (delta: -1 | 1) => {
    const { station, prefs } = this.state
    let next = adjacent(station.id, delta, prefs.mode)
    if (prefs.mode === 'shuffle') {
      if (delta === 1) this.shuffleHistory = [...this.shuffleHistory.slice(-49), station]
      else next = this.shuffleHistory.pop() ?? next
    }
    this.select(next)
  }
  private setMetadata() {
    const { station, status } = this.state
    document.title = station.name + ' · LIFANG FM 立方电台'
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return
    const session = navigator.mediaSession
    session.metadata = new MediaMetadata({
      title: station.title,
      artist: 'LIFANG FM',
      album: station.name,
      artwork: [{ src: coverUrl(station.id), sizes: '512x512', type: 'image/webp' }],
    })
    session.playbackState = status === 'playing' ? 'playing' : 'paused'
    const actions: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
      play: this.play,
      pause: this.pause,
      previoustrack: () => this.step(-1),
      nexttrack: () => this.step(1),
      seekto: ({ seekTime }) => {
        if (seekTime !== undefined) this.seek(seekTime)
      },
    }
    for (const [action, fn] of Object.entries(actions)) {
      try {
        session.setActionHandler(action as MediaSessionAction, fn)
      } catch {
        /* Some headsets only support play and pause. */
      }
    }
  }
  dispose() {
    this.pause()
    window.clearTimeout(this.noticeTimer)
    window.removeEventListener('hashchange', this.route)
    this.mixer?.close()
  }
}
export const radio = new Radio()
if (import.meta.hot) import.meta.hot.dispose(() => radio.dispose())
