import { layers, type Layer, type Mix } from '../stations'

type Sound = {
  gain: GainNode
  source?: AudioBufferSourceNode
  load?: AbortController
  buffer?: AudioBuffer
}

// Keep the song streaming. Only decode the shorter ambience loops that the listener enables.
export class Mixer {
  readonly context = new AudioContext()
  private readonly master = this.context.createGain()
  private readonly music = this.context.createGain()
  private readonly effects = new Map<Layer, Sound>()
  private onError: (layer: Layer) => void

  constructor(element: HTMLAudioElement, onError: (layer: Layer) => void) {
    this.onError = onError
    this.master.gain.value = 0
    const compressor = this.context.createDynamicsCompressor()
    compressor.threshold.value = -6
    compressor.knee.value = 5
    compressor.ratio.value = 8
    compressor.attack.value = 0.003
    compressor.release.value = 0.22
    this.master.connect(compressor).connect(this.context.destination)
    this.context.createMediaElementSource(element).connect(this.music).connect(this.master)
    for (const id of layers) {
      const gain = this.context.createGain()
      gain.gain.value = 0
      gain.connect(this.master)
      this.effects.set(id, { gain })
    }
  }
  private ramp(node: GainNode, value: number, time = 0.04) {
    const t = this.context.currentTime
    node.gain.cancelScheduledValues(t)
    node.gain.setTargetAtTime(value, t, time)
  }
  setMix(mix: Mix, volume: number, playing: boolean) {
    this.ramp(this.master, volume / 100, 0.015)
    this.ramp(this.music, mix.music / 100)
    for (const [id, layer] of this.effects) {
      const value = playing ? mix[id] : 0
      this.ramp(layer.gain, value / 100, 0.075)
      if (value > 0) {
        if (!layer.source && !layer.load) void this.startLoop(id, layer)
      } else {
        layer.load?.abort()
        layer.load = undefined
        if (layer.source) {
          const old = layer.source
          const tail = layer.gain
          old.stop(this.context.currentTime + 0.32)
          old.onended = () => {
            old.disconnect()
            tail.disconnect()
          }
          // Keep the fading source on its own gain when the user quickly unmutes.
          layer.gain = this.context.createGain()
          layer.gain.gain.value = 0
          layer.gain.connect(this.master)
          layer.source = undefined
        }
      }
    }
  }
  private async startLoop(id: Layer, layer: Sound) {
    const request = new AbortController()
    layer.load = request
    try {
      if (!layer.buffer) {
        const response = await fetch('/audio/' + id + '.mp3', { signal: request.signal })
        if (!response.ok) throw new Error('Ambient audio unavailable')
        const buffer = await this.context.decodeAudioData(await response.arrayBuffer())
        if (request.signal.aborted) return
        layer.buffer = buffer
      }
      if (request.signal.aborted) return
      const source = this.context.createBufferSource()
      source.buffer = layer.buffer
      source.loop = true
      source.connect(layer.gain)
      source.start()
      layer.source = source
    } catch {
      if (!request.signal.aborted) this.onError(id)
    } finally {
      if (layer.load === request) layer.load = undefined
    }
  }
  close() {
    for (const layer of this.effects.values()) layer.load?.abort()
    void this.context.close()
  }
}

// Some browsers decode MP3 but expose no Web Audio API. Keep the ambience
// controls usable there, with native looping instead of decoded audio buffers.
export class ElementMixer {
  private music: HTMLAudioElement
  private effects = new Map<Layer, HTMLAudioElement>()
  private onError: (layer: Layer) => void

  constructor(music: HTMLAudioElement, onError: (layer: Layer) => void) {
    this.music = music
    this.onError = onError
  }

  setMix(mix: Mix, volume: number, playing: boolean) {
    this.music.volume = (volume * mix.music) / 10000
    this.music.muted = volume === 0 || mix.music === 0
    for (const id of layers) {
      let sound = this.effects.get(id)
      if (!playing || mix[id] === 0) {
        sound?.pause()
        continue
      }
      if (!sound || sound.error) {
        sound = new Audio('/audio/' + id + '.mp3')
        sound.loop = true
        this.effects.set(id, sound)
      }
      sound.volume = (volume * mix[id]) / 10000
      sound.muted = volume === 0
      if (sound.paused) {
        void sound.play().catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          this.onError(id)
        })
      }
    }
  }

  close() {
    for (const sound of this.effects.values()) {
      sound.pause()
      sound.removeAttribute('src')
      sound.load()
    }
    this.effects.clear()
  }
}
