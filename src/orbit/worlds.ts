export const worlds = [
  {
    id: 'tide',
    name: '潮汐星',
    en: 'Thalassa',
    color: '#89cfff',
    ring: '#ffd6aa',
    rings: true,
    tags: ['共情', '直觉', '自由'],
    place: '无边的海面',
    scene: '引力会把海水拉向天空，云端也有潮汐。',
  },
  {
    id: 'ember',
    name: '烬火星',
    en: 'Ignis',
    color: '#ff9060',
    ring: '#ffab74',
    rings: false,
    tags: ['热忱', '勇气', '创造'],
    place: '赤红的火山口',
    scene: '每当有新的念头诞生，地表就亮起一道金色的裂隙。',
  },
  {
    id: 'veil',
    name: '暮云星',
    en: 'Vesper',
    color: '#d4afff',
    ring: '#ffc8e6',
    rings: true,
    tags: ['灵感', '浪漫', '好奇'],
    place: '紫色的云层',
    scene: '这里有两个黄昏，一个留给今天，一个留给梦。',
  },
  {
    id: 'isle',
    name: '森屿星',
    en: 'Viridia',
    color: '#84ffe2',
    ring: '#b8eed6',
    rings: false,
    tags: ['生机', '耐心', '温柔'],
    place: '会移动的岛屿',
    scene: '岛屿随季节缓缓漂移，迷路的人总能遇见新大陆。',
  },
  {
    id: 'dune',
    name: '流金星',
    en: 'Aurelia',
    color: '#ffd692',
    ring: '#ffe9c6',
    rings: true,
    tags: ['信念', '明亮', '坚定'],
    place: '金色沙丘',
    scene: '一粒沙就能储存一天的阳光。即使到了午夜，脚下也会发亮。',
  },
  {
    id: 'ice',
    name: '霜镜星',
    en: 'Nivis',
    color: '#cceaff',
    ring: '#defaff',
    rings: false,
    tags: ['清醒', '专注', '安静'],
    place: '透明的冰原',
    scene: '冰层把每一道流星的轨迹冻住，夜里能看见一整年的星空。',
  },
] as const
export type Kind = (typeof worlds)[number]['id']
export interface Planet {
  name: string
  kind: Kind
  rings: boolean
  moons: number
  hue: number
  variant: number
}
export type System = [Planet] | [Planet, Planet]
// Each landscape has its own naming vocabulary and physical oddities.
const lore = {
  tide: {
    names: ['听潮', '沧澜', '汐蓝', '远帆', '深蓝', '浮光', '海镜', '潮音'],
    scenes: [
      '月亮从海底升起。鲸群在月光下交换白天收集的声音。',
      '这颗星球没有陆地。每一艘船，都把另一艘船当作港口。',
      '退潮时，海床上露出的星图恰好指向你回家的方向。',
      '一场雨从海面落向星空，变成从这里出发的流星。',
    ],
  },
  ember: {
    names: ['焰心', '烬光', '烈曜', '赤熔', '初燃', '夜火', '烁石', '燎原'],
    scenes: [
      '火山喷出千万颗会发光的种子，冷却以后，长成玻璃森林。',
      '这里的太阳很远，整颗星球靠自己的热度度过了漫长的冬天。',
      '峡谷里永远是黄昏。每隔一年，熔岩河便会改写一次地图。',
      '黑色的山脊下藏着滚烫的河流。入夜以后，整片大地像心脏一样跳动。',
    ],
  },
  veil: {
    names: ['暮紫', '微澜', '绮梦', '云幕', '幻月', '紫暮', '星雾', '雾眠'],
    scenes: [
      '风把云卷成巨大的玫瑰。花开到第七层，天才会亮。',
      '迷雾里漂浮着无数闪电，只有闭上眼睛才能看见它们的颜色。',
      '这里的云比海洋还深。每次做梦，都像一次深潜。',
      '两片不同颜色的云相撞，就会落下一场带着花香的雨。',
    ],
  },
  isle: {
    names: ['浮岛', '青屿', '森语', '苔光', '春野', '苍翠', '叶舟', '南风'],
    scenes: [
      '黄昏时，整座森林沿着赤道散步。第二天推开窗，又是一片新的风景。',
      '这里的树会在年轮里记下声音。贴近树干，能听见百年前的春天。',
      '当最后一片叶子变黄，另一座岛屿就会开始发芽。',
      '海风把种子带到天空，云里长出了第二座森林。',
    ],
  },
  dune: {
    names: ['鎏金', '流沙', '金曜', '长昼', '朝晖', '琥珀', '夕照', '日冕'],
    scenes: [
      '云层里飘着细小的金属，日出时分，整个天空都会响起风铃声。',
      '风在沙丘上写信。只有站在很远的地方，才能读懂它写了什么。',
      '这颗星球的一天很长，足够骑着风穿过一整片金色的荒原。',
      '风暴经过之后，散落的沙粒会排成昨夜的星座。',
    ],
  },
  ice: {
    names: ['霜弦', '冰川', '雪境', '极光', '永夜', '寒镜', '初雪', '霜白'],
    scenes: [
      '地平线上的每一座冰山，都封存着一次没来得及告别的日落。',
      '脚下三千米，冰层包着一片温暖的海。那里正值盛夏。',
      '雪花在这里落得很慢。你有一整个冬天，等它落到手心里。',
      '白昼只有几分钟，余下的时间，极光会替太阳照亮冰原。',
    ],
  },
}

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
export function hash(text: string) {
  let n = 2166136261
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
export function prng(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const cleanName = (name: string) =>
  Array.from(
    name
      .normalize('NFC')
      .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')
      .trim(),
  )
    .slice(0, 24)
    .join('')
export function randomName() {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]
  return (
    pick([
      '橘子',
      '冬日',
      '失眠',
      '银河',
      '深海',
      '天台',
      '落日',
      '夏夜',
      '薄荷',
      '宇航',
      '月光',
      '小熊',
      '晚风',
      '星野',
      '气泡',
      '漫游',
      '宇宙',
      '流浪',
      '云朵',
      '极地',
    ]) +
    pick([
      '小狗',
      '信差',
      '冰川',
      '飞行员',
      '蜗牛',
      '汽水',
      '猫咪',
      '旅人',
      '邮局',
      '碎片',
      '水母',
      '船长',
      '鲸鱼',
      '狐狸',
      '月亮',
      '蝴蝶',
      '行星',
      '电台',
      '泡芙',
      '唱片',
    ])
  )
}
export function describe(kind: Kind) {
  return worlds.find((x) => x.id === kind)!
}
export function createPlanet(input: string, kind?: Kind, variant = 0): Planet {
  const name = cleanName(input)
  const random = prng(hash(name + '-' + variant))
  const original = worlds[Math.floor(random() * worlds.length)]
  const style = kind ? describe(kind) : original
  return {
    name,
    kind: style.id,
    rings: style.rings,
    moons: 1 + Math.floor(random() * 3),
    hue: Math.round(random() * 38 - 19),
    variant,
  }
}
export function demo(kind: Kind): Planet {
  return { ...createPlanet('', kind), moons: 2, hue: 0 }
}
export const start: System = [demo('tide')]
export function attributes(planet: Planet) {
  const seed = hash(planet.name + '/' + planet.kind + '/' + planet.variant)
  const random = prng(seed)
  const isDemo = !planet.name
  const style = describe(planet.kind)
  const details = lore[planet.kind]
  const name = details.names[(seed >>> 11) % details.names.length] + '星'
  const stories = [style.scene, ...details.scenes]
  const tilt = isDemo ? -0.34 : -0.14 - random() * 0.46
  const openness = isDemo ? 0.215 : 0.115 + random() * 0.24
  const spin = isDemo ? 0.14 : random()
  return {
    seed,
    tilt,
    openness,
    spin,
    style,
    name,
    story: stories[(seed >>> 21) % stories.length],
    diameter: Math.round(5430 + random() * 93600),
    day: Math.round((9 + random() * 60) * 10) / 10,
    id: 'LF–' + (seed % 1000000).toString().padStart(6, '0'),
    trait: style.tags[seed % 3],
    twist: isDemo ? 0 : (random() - 0.5) * 0.48,
  }
}
const times = [
  '每隔一个漫长的冬天',
  '每当两颗星球靠近',
  '在两颗星球重叠的那一刻',
  '当这里的太阳落山',
  '在彼此最近的那个夜晚',
  '每次一同穿过彗星的尾巴',
]
const meetings = [
  '会升起同一种颜色的极光',
  '会下起同一场流星雨',
  '会有一座光桥短暂地连接彼此',
  '会听见对方星球上最轻的声音',
  '会同时迎来三分钟的白昼',
  '会飘过来自对方的微光',
]
export function connection(system: System) {
  const seed = hash(
    system
      .map((item) => item.name)
      .sort()
      .join('/'),
  )
  const a = describe(system[0].kind).place,
    b = describe(system[1]?.kind ?? system[0].kind).place
  const place = a === b ? '两颗星球的地平线上' : a + '与' + b + '之间'
  return {
    distance: (1.2 + (seed % 980) / 100).toFixed(2),
    period: 7 + ((seed >>> 13) % 357),
    title: ['双星共振', '双星潮汐', '双星回声', '双星引力'][seed % 4],
    story:
      times[seed % times.length] + '，' + place + meetings[(seed >>> 7) % meetings.length] + '。',
  }
}

function encode(planet: Planet) {
  return [planet.name, planet.kind, +planet.rings, planet.moons, planet.hue, planet.variant]
}
function decode(input: unknown): Planet | undefined {
  if (!Array.isArray(input) || input.length !== 6) return
  const [name, kind, ring, moons, hue, variant] = input
  if (
    typeof name !== 'string' ||
    !cleanName(name) ||
    !worlds.some((w) => w.id === kind) ||
    ![0, 1].includes(ring) ||
    ![moons, hue, variant].every(Number.isInteger) ||
    moons < 0 ||
    moons > 3 ||
    hue < -180 ||
    hue > 180 ||
    variant < 0 ||
    variant > 9999
  )
    return
  return { name: cleanName(name), kind, rings: !!ring, moons, hue, variant }
}
// Share all creative choices in the fragment. The server receives no names.
export function serialize(system: System) {
  const bytes = new TextEncoder().encode(JSON.stringify(system.map(encode)))
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
export function parse(encoded: string): System | undefined {
  try {
    if (encoded.length > 1024 || !/^[\w-]+$/.test(encoded)) return
    const bytes = Uint8Array.from(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')), (ch) =>
      ch.charCodeAt(0),
    )
    const items: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!Array.isArray(items) || ![1, 2].includes(items.length)) return
    const a = decode(items[0])
    if (!a) return
    if (items.length === 1) return [a]
    const b = decode(items[1])
    if (b) return [a, b]
  } catch {
    return
  }
}
export function shareAddress(system: System, note = '') {
  const url = new URL(location.href)
  url.search = ''
  const params = new URLSearchParams({ p: serialize(system) })
  if (note.trim()) params.set('note', note.trim().slice(0, 100))
  url.hash = params.toString()
  return url.href
}
export function readLink(fragment: string) {
  if (!fragment.startsWith('#p=') || fragment.length > 2800) return
  const params = new URLSearchParams(fragment.slice(1))
  const system = parse(params.get('p') ?? '')
  if (!system) return
  return { system, note: (params.get('note') ?? '').trim().slice(0, 100) }
}
export const libraryKey = 'lifang.planets.v1'
export function readLibrary() {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(libraryKey) ?? '[]')
    if (Array.isArray(data))
      return data.filter((v): v is string => typeof v === 'string' && !!parse(v)).slice(0, 100)
  } catch {
    /* Private browsing can block access to the storage area. */
  }
  return []
}
