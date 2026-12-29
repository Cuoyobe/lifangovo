export const layers = ['surf', 'shower', 'fire', 'rails'] as const
export type Layer = (typeof layers)[number]
export type Mix = Record<'music' | Layer, number>

const dry: Mix = { music: 85, surf: 0, shower: 0, fire: 0, rails: 0 }

// The dial is fictional. A stable id is also used for URLs, local settings and assets.
export const stations = [
  {
    id: 'coast',
    name: '落日海岸',
    english: 'Sunset Coast',
    frequency: '87.6',
    genre: 'Lo-fi Beats',
    title: 'Tangerine Tide',
    duration: 126,
    caption: '海风，橘子汽水，和一首没放完的歌。',
    alt: '戴着耳机的旅行者倚着栏杆，望向橙色晚霞下的海岸小城。',
    mix: { ...dry, surf: 32 },
    tint: '#ffcc78',
    sky: '#0f4582',
    focus: 0.72,
  },
  {
    id: 'rain',
    name: '霓虹夜雨',
    english: 'Neon Rain',
    frequency: '91.2',
    genre: 'Midnight Jazz',
    title: 'Window Seat',
    duration: 136,
    caption: '末班车开过，雨还在替钢琴打拍子。',
    alt: '旅行者在檐下看着列车驶过高架，霓虹倒映在雨中的街道上。',
    mix: { ...dry, shower: 36 },
    tint: '#8ce6ff',
    sky: '#09354e',
    focus: 0.7,
  },
  {
    id: 'meadow',
    name: '云上旷野',
    english: 'Sky Meadow',
    frequency: '95.4',
    genre: 'Acoustic',
    title: 'Daydream in Green',
    duration: 126,
    caption: '风把云推得很远，草地上没有钟。',
    alt: '旅行者坐在开满雏菊的山坡，远处有湖泊和风车。',
    mix: { ...dry },
    tint: '#ffe18a',
    sky: '#116881',
    focus: 0.69,
  },
  {
    id: 'snow',
    name: '极光雪境',
    english: 'Polar Glow',
    frequency: '101.6',
    genre: 'Ambient Piano',
    title: 'Embers in the Snow',
    duration: 142,
    caption: '手心的热可可还没凉，极光就来了。',
    alt: '旅行者在雪屋外捧着一杯热饮，绿色极光掠过群山。',
    mix: { ...dry, fire: 27 },
    tint: '#96f3cd',
    sky: '#0b2850',
    focus: 0.75,
  },
  {
    id: 'train',
    name: '星河列车',
    english: 'Midnight Express',
    frequency: '106.8',
    genre: 'Downtempo',
    title: 'After Midnight',
    duration: 144,
    caption: '下一站是黎明，今晚可以睡得久一点。',
    alt: '旅行者靠着列车车窗，车厢沿着云海驶入紫色的星河。',
    mix: { ...dry, rails: 34 },
    tint: '#e5c7ff',
    sky: '#252047',
    focus: 0.72,
  },
] as const

export type Station = (typeof stations)[number]
export type StationId = Station['id']

export const sceneUrl = (id: StationId) => '/scenes/' + id + '.webp'
export const thumbnailUrl = (id: StationId) => '/scenes/' + id + '-small.webp'
export const coverUrl = (id: StationId) => '/covers/' + id + '.webp'

export function findStation(id: string) {
  return stations.find((station) => station.id === id)
}
export function stationLink(id: StationId) {
  const link = new URL('/', location.origin)
  link.hash = id
  return link.href
}
export function clock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds))
  return [Math.floor(total / 60), total % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
export const stationNumber = (id: StationId) =>
  String(stations.findIndex((item) => item.id === id) + 1).padStart(2, '0')
