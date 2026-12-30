import { useEffect, useRef, useState } from 'react'
import { Music2, Pause, Play, Plus, SkipForward, X } from 'lucide-react'
import type { Spectrum } from './light'
type Props = { power: Spectrum; toast: (message: string) => void; hidden: boolean }

export function Soundtrack({ power, toast, hidden }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const player = useRef<HTMLAudioElement>(null)
  const context = useRef<AudioContext | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)
  const queue = useRef<File[]>([])
  const current = useRef(0)
  const url = useRef('')
  const [name, setName] = useState('')
  const [order, setOrder] = useState('')
  const [playing, setPlaying] = useState(false)
  const [dropping, setDropping] = useState(false)

  function connectVisualizer(audio: HTMLAudioElement) {
    if (!window.AudioContext || context.current) return
    let ac: AudioContext | undefined
    try {
      ac = new AudioContext()
      const sensor = ac.createAnalyser()
      sensor.fftSize = 512
      sensor.smoothingTimeConstant = 0.61
      sensor.connect(ac.destination)
      ac.createMediaElementSource(audio).connect(sensor)
      context.current = ac
      analyser.current = sensor
    } catch {
      // A restricted context can still allow native audio playback.
      void ac?.close()
    }
  }
  async function play(announce = false) {
    const audio = player.current!
    const source = url.current
    try {
      connectVisualizer(audio)
      const unlock = context.current?.state === 'suspended' ? context.current.resume() : undefined
      await Promise.all([audio.play(), unlock])
      if (url.current !== source) return
      if (announce)
        toast(analyser.current ? '已开启音乐律动 · 文件仅在本机播放' : '当前浏览器仅支持本地播放')
    } catch (e) {
      if (url.current !== source || (e instanceof Error && e.name === 'AbortError')) return
      audio.pause()
      setPlaying(false)
      if (e instanceof Error && e.name === 'NotAllowedError') {
        toast('请点播放按钮开始收听')
      } else {
        toast('此浏览器无法播放该音频，请换个文件或浏览器')
      }
    }
  }
  function choose(at: number, announce = false) {
    const track = queue.current[at]
    if (!track) return
    const audio = player.current!
    audio.pause()
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = URL.createObjectURL(track)
    audio.src = url.current
    audio.volume = 0.6
    current.current = at
    setName(track.name.replace(/\.[^.]+$/, '') || '本地音乐')
    setOrder(queue.current.length > 1 ? at + 1 + ' / ' + queue.current.length : '')
    void play(announce)
  }
  function load(files: FileList | null) {
    const tracks = Array.from(files ?? []).filter(
      (f) => f.type.startsWith('audio/') || /\.(mp3|m4a|flac|ogg|wav|aac|opus)$/i.test(f.name),
    )
    if (!tracks.length) {
      toast('请导入音频文件，如 MP3 或 WAV')
      return
    }
    queue.current = tracks
    choose(0, true)
  }
  function next() {
    choose((current.current + 1) % queue.current.length)
  }
  function clear() {
    const audio = player.current!
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = ''
    queue.current = []
    setName('')
    setPlaying(false)
  }
  useEffect(() => {
    let id = 0
    const samples = new Uint8Array(48)
    const measure = () => {
      const node = analyser.current
      if (node) {
        node.getByteFrequencyData(samples)
        power.update(samples)
      }
      id = requestAnimationFrame(measure)
    }
    if (playing) measure()
    return () => {
      cancelAnimationFrame(id)
      power.clear()
    }
  }, [playing, power])
  useEffect(() => {
    const playerEl = player.current
    return () => {
      playerEl?.pause()
      if (url.current) URL.revokeObjectURL(url.current)
      if (context.current) void context.current.close()
    }
  }, [])
  // Keep drop handlers mounted through changes to the currently playing track.
  useEffect(() => {
    function over(e: DragEvent) {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      setDropping(true)
    }
    function leave(e: DragEvent) {
      if (!e.relatedTarget) setDropping(false)
    }
    function drop(e: DragEvent) {
      e.preventDefault()
      setDropping(false)
      if (e.dataTransfer?.files.length) load(e.dataTransfer.files)
    }
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  })
  return (
    <>
      <audio
        ref={player}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={next}
      />
      <input
        hidden
        type="file"
        ref={input}
        multiple
        accept="audio/*"
        aria-label="选择本地音乐"
        onChange={(e) => {
          load(e.target.files)
          e.target.value = ''
        }}
      />
      <div
        className={'sound' + (playing ? ' playing' : '') + (name ? ' has-file' : '')}
        hidden={hidden}
      >
        {name ? (
          <>
            <button
              className="sound-play"
              aria-label={playing ? '暂停音乐' : '继续音乐'}
              onClick={() => (playing ? player.current?.pause() : void play())}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <div className="track">
              <b>{name}</b>
              <small>{order || '本地音乐'}</small>
            </div>
            {order && (
              <button onClick={next} aria-label="下一首">
                <SkipForward />
              </button>
            )}
            <button onClick={() => input.current?.click()} aria-label="更换音乐">
              <Music2 />
            </button>
            <button onClick={clear} aria-label="移除音乐">
              <X />
            </button>
          </>
        ) : (
          <button
            className="import"
            onClick={() => input.current?.click()}
            title="音乐只在本机播放，可一次导入多首"
            aria-label="音乐律动 导入音乐，点亮星球"
          >
            <span className="equalizer">
              {[6, 14, 22, 11, 18, 9, 5].map((h, i) => (
                <i key={i} style={{ height: h, animationDelay: -i * 0.3 + 's' }} />
              ))}
            </span>
            <span className="import-copy">
              <strong>音乐律动</strong>
              <small>导入音乐，点亮星球</small>
            </span>
            <Plus className="add-track" />
          </button>
        )}
      </div>
      {dropping && (
        <div className="drop-zone">
          <Music2 />
          松开，播放你的音乐
        </div>
      )}
    </>
  )
}
