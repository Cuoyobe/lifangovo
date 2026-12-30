import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import {
  cleanName,
  hash,
  worlds,
  createPlanet,
  attributes,
  serialize,
  parse,
  readLink,
  connection,
  type System,
} from '../../src/orbit/worlds'
import { Camera, compose } from '../../src/orbit/renderer'
import { Spectrum } from '../../src/orbit/light'

describe('planet workshop', () => {
  it('ships both entry modules and the six local surfaces', () => {
    expect(readFileSync('index.html', 'utf-8')).toContain('/src/main.tsx')
    for (const file of [
      'src/main.tsx',
      'src/orbit/OrbitApp.tsx',
      'public/share.jpg',
      'public/favicon.svg',
      'public/touch-icon.png',
      'public/cosmos/sky.webp',
      'public/cosmos/moon.webp',
      'public/fonts/orbit.woff2',
    ]) {
      expect(existsSync(file), file).toBe(true)
    }
    expect(worlds).toHaveLength(6)
    for (const world of worlds) {
      for (const prefix of ['', 'icon-'])
        expect(existsSync('public/cosmos/' + prefix + world.id + '.webp')).toBe(true)
    }
  })
  it('maps normalized names to repeatable independent world parameters', () => {
    expect(createPlanet(' café ')).toEqual(createPlanet('cafe\u0301'))
    expect(createPlanet('云')).not.toEqual(createPlanet('云', undefined, 1))
    expect(cleanName('火'.repeat(80))).toHaveLength(24)
    const ids = new Set<string>()
    const types = new Set<string>()
    for (let i = 0; i < 128; i++) {
      const p = createPlanet('小行星' + i)
      const props = attributes(p)
      ids.add(props.id)
      types.add(p.kind)
      expect(props.name.endsWith('星')).toBe(true)
      expect(props.story.length).toBeGreaterThan(5)
      expect(props.openness).toBeLessThan(1)
      expect(hash(p.name)).toBeGreaterThanOrEqual(0)
    }
    expect(ids.size).toBeGreaterThan(120)
    expect(types.size).toBe(6)
  })
  it('serializes Unicode, rings, moons, hue, variants and two names without lossy links', () => {
    const a = { ...createPlanet('🪐月光 & 灯塔', 'tide', 46), moons: 0, hue: -150, rings: false }
    const b = createPlanet('오로라 🌻#& +', 'ember')
    for (const system of [[a], [a, b]] as System[]) {
      const code = serialize(system)
      expect(code).toMatch(/^[a-z0-9_-]+$/i)
      expect(parse(code)).toEqual(system)
      const note = '在火星 & 地球 🌕 见！'
      expect(readLink('#p=' + code + '&note=' + encodeURIComponent(note))).toEqual({ system, note })
    }
    expect(connection([a, b]).period).toBe(connection([b, a]).period)
  })
  it('rejects broken links and never interprets links as texture paths', () => {
    const row = ['Ada', 'ice', 1, 2, 0, 25]
    for (const data of [
      [],
      [row, row, row],
      ['ice'],
      [null],
      [[null, 'tide', 1, 2, 0, 0]],
      [[' ', 'tide', 1, 2, 0, 0]],
      [['x', '../../file', 1, 0, 0, 0]],
      [['x', 'ice', 1, 200, 0, 0]],
      [['x', 'ice', 1, 0, -181, 0]],
      [['x', 'ice', 1, 0, 0, -1]],
    ]) {
      expect(parse(btoa(JSON.stringify(data)))).toBeUndefined()
    }
    expect(readLink('#p=!!!')).toBeUndefined()
    expect(readLink('#p=' + 'x'.repeat(6000))).toBeUndefined()
  })
  it('keeps the export camera detached while rotation continues', () => {
    const cam = new Camera()
    cam.rotate(0, 1, 0.6)
    cam.tick(2)
    const snap = cam.snapshot()
    cam.reset()
    expect(snap.poses[0].turn).toBe(1)
    expect(snap.time).toBe(2)
    expect(cam.time).toBe(0)
    const pair = compose(1440, 2160, true, 'poster')
    expect(pair).toHaveLength(2)
    for (const p of pair) expect(p.x - p.r).toBeGreaterThan(0)
  })
  it('turns bass and spectral energy into a reversible effect', () => {
    const sensor = new Spectrum()
    sensor.update(new Uint8Array(48).fill(255))
    expect(sensor.level).toBeGreaterThan(0)
    expect(sensor.bins[40]).toBeGreaterThan(0)
    sensor.clear()
    expect(sensor.level).toBe(0)
    expect(sensor.bins.every((n) => !n)).toBe(true)
  })
})
