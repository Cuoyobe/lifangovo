import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { adjacent, initialStation, parsePreferences } from '../../src/preferences'
import { stations, layers, sceneUrl, thumbnailUrl, coverUrl, clock } from '../../src/stations'
import waves from '../../src/audio/waveforms.json'

describe('station catalog', () => {
  it('resolves all production entry points', () => {
    const html = readFileSync('radio.html', 'utf-8')
    expect(html).toContain('/src/radio.tsx')
    for (const path of [
      '/src/radio.tsx',
      '/src/App.tsx',
      '/public/radio.svg',
      '/public/radio-share.jpg',
      '/public/radio-touch.png',
    ]) {
      expect(existsSync('.' + path), path).toBe(true)
    }
  })
  it('has all artwork, MP3 files, waveform data and fallback titles', () => {
    expect(new Set(stations.map((s) => s.id)).size).toBe(stations.length)
    for (const { id, name } of stations) {
      expect(name).toHaveLength(4)
      expect(waves[id]).toHaveLength(132)
      for (const path of [sceneUrl(id), thumbnailUrl(id), coverUrl(id), '/audio/' + id + '.mp3']) {
        expect(existsSync('public' + path), path).toBe(true)
      }
    }
    for (const id of layers) expect(existsSync('public/audio/' + id + '.mp3')).toBe(true)
  })
  it('only accepts known stations in share links', () => {
    expect(initialStation('#train').id).toBe('train')
    expect(initialStation('#missing')).toBe(stations[0])
    expect(initialStation('#../secret')).toBe(stations[0])
  })
  it('wraps the dial at both ends', () => {
    expect(adjacent('coast', -1, 'cycle').id).toBe('train')
    expect(adjacent('train', 1, 'cycle').id).toBe('coast')
    expect(adjacent('snow', 1, 'repeat').id).toBe('train')
  })
  it('does not select the same station twice in shuffle mode', () => {
    for (const s of stations)
      for (const r of [0, 0.25, 0.5, 0.75, 0.99999]) {
        expect(adjacent(s.id, 1, 'shuffle', () => r).id).not.toBe(s.id)
      }
  })
  it('formats minutes without rounding up song progress', () => {
    expect([0, 5, 59.9, 142, 3600, 10800].map(clock)).toEqual([
      '00:00',
      '00:05',
      '00:59',
      '02:22',
      '60:00',
      '180:00',
    ])
  })
})

describe('preferences', () => {
  it('recovers when saved data is incomplete, duplicated or outdated', () => {
    const p = parsePreferences({
      favorites: ['rain', 'rain', 'missing'],
      volume: -1,
      motion: 0,
      mixes: { coast: { shower: 128, music: 0, surf: 'loud' }, snow: null },
      mode: 'invalid',
    })
    expect(p.favorites).toEqual(['rain'])
    expect(p.volume).toBe(0)
    expect(p.motion).toBe(true)
    expect(p.mixes.coast).toMatchObject({ shower: 100, surf: 32, music: 0 })
    expect(p.mixes.snow).toEqual(stations[3].mix)
    expect(p.mode).toBe('cycle')
  })
  it('does not share mutable defaults across stations or visits', () => {
    const a = parsePreferences(null)
    a.mixes.coast.surf = 75
    expect(a.mixes.train.surf).toBe(0)
    expect(parsePreferences(null).mixes.coast.surf).toBe(32)
  })
})
