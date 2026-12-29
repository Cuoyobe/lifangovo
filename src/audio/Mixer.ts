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
          old.stop(this.context.currentTime + 0.32)
          old.onended = () => old.disconnect()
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
