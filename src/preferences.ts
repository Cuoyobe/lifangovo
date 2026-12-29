import { layers, stations, findStation, type Mix, type StationId } from './stations'

export type Mode = 'cycle' | 'repeat' | 'shuffle'
export type Preferences = {
  favorites: StationId[]
  mixes: Record<StationId, Mix>
  volume: number
  mode: Mode
  motion: boolean
}

const key = 'lifang-fm-v1'
const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const level = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : fallback

export function parsePreferences(input: unknown): Preferences {
  const data = isObject(input) ? input : {}
  const favorites = Array.isArray(data.favorites) ? data.favorites : []
  const mixes = {} as Preferences['mixes']
  const source = isObject(data.mixes) ? data.mixes : {}
  for (const { id, mix } of stations) {
    const saved = source[id]
    mixes[id] = { ...mix }
    if (isObject(saved))
      for (const name of ['music', ...layers] as const) {
        mixes[id][name] = level(saved[name], mix[name])
      }
  }
  return {
    favorites: stations.map(({ id }) => id).filter((id) => favorites.includes(id)),
    mixes,
    volume: level(data.volume, 72),
    mode: data.mode === 'repeat' || data.mode === 'shuffle' ? data.mode : 'cycle',
    motion: data.motion !== false,
  }
}

export function restorePreferences() {
  try {
    return parsePreferences(JSON.parse(localStorage.getItem(key) ?? '{}'))
  } catch {
    return parsePreferences(null)
  }
}
export function savePreferences(prefs: Preferences) {
  try {
    localStorage.setItem(key, JSON.stringify(prefs))
    return true
  } catch {
    return false
  }
}

export function initialStation(hash: string) {
  return findStation(hash.slice(1)) ?? stations[0]
}

export function adjacent(id: StationId, delta: -1 | 1, mode: Mode, random = Math.random) {
  const n = stations.length
  const index = stations.findIndex((s) => s.id === id)
  const steps = mode === 'shuffle' && delta === 1 ? 1 + Math.floor(random() * (n - 1)) : delta
  return stations[(index + steps + n) % n]
}
