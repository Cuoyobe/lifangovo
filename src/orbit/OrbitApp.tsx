import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  ArrowUpRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Dices,
  Download,
  Ellipsis,
  Heart,
  Link2,
  Orbit,
  Pause,
  Play,
  Scan,
  Shrink,
  SlidersHorizontal,
  Radio,
  Mail,
  Infinity as Pair,
} from 'lucide-react'
import {
  attributes,
  cleanName,
  connection,
  createPlanet,
  demo,
  describe,
  libraryKey,
  randomName,
  readLibrary,
  readLink,
  serialize,
  shareAddress,
  start,
  worlds,
  type System,
  type Planet,
  type Kind,
} from './worlds'
import { Mini, Stage } from './Stage'
import { Camera } from './renderer'
import { Spectrum } from './light'
import { Poster } from './Poster'
import { Soundtrack } from './Soundtrack'

import { Mark, Spark, Title, Round, Modal, Tune, Library } from './Controls'
type Dialog = 'library' | 'download' | 'details' | 'share' | 'tune' | 'letter' | null
function getShared() {
  return readLink(location.hash)
}
function setWorldInUrl(value?: System, replace = false) {
  const url = new URL(location.href)
  url.hash = value ? 'p=' + serialize(value) : ''
  if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null, '', url)
}
const blank: [string, string] = ['', '']
function initialNames(seed?: System): [string, string] {
  return seed ? [seed[0].name, seed[1]?.name ?? ''] : blank
}
export default function OrbitApp() {
  const [link] = useState(getShared)
  const shared = link?.system
  const [message, setMessage] = useState(link?.note ?? '')
  const [outgoing, setOutgoing] = useState('')
  const [system, setSystem] = useState<System>(shared ?? start)
  const [result, setResult] = useState(!!shared)
  const [names, setNames] = useState(initialNames(shared))
  const [active, setActive] = useState(0)
  const [chosen, setChosen] = useState<[boolean, boolean]>([false, false])
  const [dialog, setDialog] = useState<Dialog>(null)
  const [immersive, setImmersive] = useState(false)
  const [frozen, setFrozen] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [items, setItems] = useState(readLibrary)
  const [notice, setNotice] = useState(
    location.hash.startsWith('#p=') && !shared ? '链接不完整，试试生成一颗新星球吧' : '',
  )
  const [copied, setCopied] = useState(false)
  const [draft, setDraft] = useState<Planet>()
  const timer = useRef(0)
  const [camera] = useState(() => new Camera())
  const [power] = useState(() => new Spectrum())
  const inputs = useRef<Array<HTMLInputElement | null>>([])
  const duo = system.length === 2
  const planet = system[active] ?? system[0],
    data = attributes(planet)
  const kindIndex = worlds.findIndex((w) => w.id === planet.kind)
  const combined = connection(system)
  const id = serialize(system)
  const saved = items.includes(id)

  function toast(text: string) {
    window.clearTimeout(timer.current)
    setNotice(text)
    timer.current = window.setTimeout(() => setNotice(''), 2600)
  }
  useEffect(() => {
    const pop = () => {
      const next = getShared()
      const value = next?.system
      setMessage(next?.note ?? '')
      setOutgoing('')
      setSystem(value ?? start)
      setResult(!!value)
      setNames(initialNames(value))
      setActive(0)
      setChosen([false, false])
      setDialog(null)
      setImmersive(false)
      camera.reset()
    }
    const storage = (e: StorageEvent) => {
      if (e.key === libraryKey) setItems(readLibrary())
    }
    window.addEventListener('hashchange', pop)
    window.addEventListener('storage', storage)
    const clear = window.setTimeout(() => setNotice(''), 3600)
    return () => {
      window.clearTimeout(clear)
      window.clearTimeout(timer.current)
      window.removeEventListener('hashchange', pop)
      window.removeEventListener('storage', storage)
    }
  }, [camera])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !dialog) setImmersive(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [dialog])
  const close = () => setDialog(null)
  function enter(value: System) {
    camera.reset()
    setMessage('')
    setOutgoing('')
    setSystem(value)
    setResult(true)
    setNames(initialNames(value))
    setActive(0)
    setChosen([false, false])
    setWorldInUrl(value)
    close()
    setImmersive(false)
  }
  function reset(two: boolean, keep = false) {
    setMessage('')
    setOutgoing('')
    const primary = keep ? system[0] : demo('tide')
    const next: System = two ? [primary, demo('veil')] : [primary]
    camera.reset()
    setActive(0)
    setSystem(next)
    setNames(keep ? [primary.name, ''] : [names[0], two ? names[1] : ''])
    setChosen([keep, false])
    setResult(false)
    setWorldInUrl()
    close()
  }
  function update(p: Planet) {
    const next: System = system[1] ? (active === 0 ? [p, system[1]] : [system[0], p]) : [p]
    setSystem(next)
    if (result) {
      setWorldInUrl(next, !message)
      setMessage('')
    } else setChosen((old) => (active === 0 ? [true, old[1]] : [old[0], true]))
  }
  function pick(kind: Kind) {
    update({ ...planet, kind, rings: describe(kind).rings })
  }
  function step(delta: number) {
    pick(worlds[(kindIndex + delta + worlds.length) % worlds.length].id)
  }
  function create(random: boolean) {
    function next(index: 0 | 1) {
      const preset = system[index] ?? system[0]
      const name = random ? randomName() : cleanName(names[index])
      if (!name) {
        inputs.current[index]?.focus()
        toast(index === 0 ? '先输入一个名字，或试试随机生成' : '再输入一个名字，就可以相遇了')
        return
      }
      if (!random && chosen[index] && preset.name === name) return preset
      return createPlanet(name, chosen[index] && !preset.name ? preset.kind : undefined)
    }
    const first = next(0)
    if (!first) return
    if (!duo) {
      enter([first])
      return
    }
    const second = next(1)
    if (second) enter([first, second])
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    create(false)
  }
  function toggleItem(code: string) {
    const exists = items.includes(code)
    if (!exists && items.length >= 100) {
      toast('星系已满，请先移除一项收藏')
      return
    }
    const next = exists ? items.filter((v) => v !== code) : [code, ...items]
    try {
      localStorage.setItem(libraryKey, JSON.stringify(next))
    } catch {
      toast('浏览器禁止存储，可以复制分享链接保留作品')
      return
    }
    setItems(next)
    toast(exists ? '已从我的星系移除' : '已收藏到我的星系')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareAddress(system, outgoing))
      setCopied(true)
    } catch {
      document.querySelector<HTMLInputElement>('.share-url')?.select()
      toast('链接已选中，请手动复制')
    }
  }
  const share = () => {
    setCopied(false)
    setDialog('share')
  }
  const select = (index: number) => setActive(index)
  function setInput(index: 0 | 1, value: string) {
    setNames((prev) => (index === 0 ? [value, prev[1]] : [prev[0], value]))
  }
  const input = (index: 0 | 1, placeholder: string) => (
    <input
      aria-label={placeholder}
      name={index === 0 ? 'first' : 'second'}
      maxLength={24}
      value={names[index]}
      placeholder={placeholder}
      ref={(el) => {
        inputs.current[index] = el
      }}
      autoComplete="off"
      onFocus={() => setActive(index)}
      onChange={(e) => setInput(index, e.target.value)}
    />
  )
  const heading = duo ? combined.title : data.name
  const byline = system.map((k) => k.name).join('  ×  ')
  const caption = duo ? combined.story : data.story
  return (
    <main
      className={
        'universe' +
        (duo ? ' duo' : '') +
        (result ? ' result' : '') +
        (immersive ? ' immersive' : '') +
        (frozen ? ' paused' : '')
      }
    >
      <Stage
        system={system}
        camera={camera}
        select={select}
        active={active}
        power={power}
        still={frozen || !!dialog}
        immersive={immersive}
      />
      <header className="masthead" hidden={immersive}>
        <button
          type="button"
          aria-label="LIFANG 返回造星首页"
          className="identity"
          onClick={() => reset(false)}
        >
          <Mark />
          <span>LIFANG</span>
        </button>
        <nav aria-label="创造模式">
          <button aria-pressed={!duo} onClick={() => reset(false)}>
            <Orbit />
            单星创造
          </button>
          <button aria-pressed={duo} onClick={() => reset(true, result && !duo)}>
            <Pair />
            双星相遇
          </button>
        </nav>
        <div className="header-tools">
          <button
            className="library-btn"
            aria-label="我的星系"
            onClick={() => setDialog('library')}
          >
            <Heart size={18} />
            <span>我的星系</span>
            {items.length > 0 && <i />}
          </button>
          <i className="separator" />
          <Round
            label={frozen ? '恢复自转' : '暂停自转'}
            extra="motion-btn"
            click={() => setFrozen((v) => !v)}
          >
            {frozen ? <Play /> : <Pause />}
          </Round>
          <Round label="沉浸模式" click={() => setImmersive(true)}>
            <Scan />
          </Round>
        </div>
      </header>
      <section className="copy" hidden={immersive} aria-label={result ? '我的作品' : '创建星球'}>
        {!result ? (
          <>
            <div className="intro">
              <div className="eyebrow">
                <Spark />
                <span>{duo ? 'Binary system' : 'Planet generator'}</span>
                <i />
              </div>
              <Title duo={duo} />
              <p>
                {duo
                  ? '输入两个名字，让彼此的星球在同一片星空相遇。'
                  : '输入名字，造一颗会随音乐跳动的星球。'}
              </p>
            </div>
            <form className="forge" onSubmit={submit}>
              <div className="entry">
                {input(0, duo ? '你的名字' : '输入你的名字或昵称')}
                {duo && (
                  <>
                    <Pair size={19} />
                    {input(1, '另一个名字')}
                  </>
                )}
                <button className="sun-button" type="submit">
                  {duo ? '双星相遇' : '生成星球'}
                  <ArrowUpRight size={19} />
                </button>
              </div>
              <button className="shuffle" type="button" onClick={() => create(true)}>
                <Dices size={18} />
                随机生成
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="intro discovery" key={id}>
              <div className="eyebrow">
                <Spark />
                <span>{duo ? 'BINARY SYSTEM' : data.id}</span>
                <i />
              </div>
              <p className="owner" title={byline}>
                {duo ? byline : byline + '的星球'}
              </p>
              <h1>{heading}</h1>
            </div>
            <div className="findings">
              {message ? (
                <button className="open-letter" onClick={() => setDialog('letter')}>
                  <Mail />
                  查收星际来信 <ArrowUpRight />
                </button>
              ) : (
                <p className="story">{caption}</p>
              )}
              <dl className="readings">
                {(duo
                  ? [
                      ['相遇周期', combined.period + ' 天'],
                      ['最近距离', combined.distance + ' 光秒'],
                      ['卫星总数', String(system[0].moons + system[1].moons)],
                    ]
                  : [
                      ['星球气质', data.trait],
                      ['自转周期', data.day + ' h'],
                      ['卫星数量', String(planet.moons)],
                    ]
                ).map(([key, val]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
              <div className="actions">
                <button className="sun-button" onClick={() => setDialog('download')}>
                  <Download size={18} />
                  保存壁纸
                </button>
                <Round
                  label={saved ? '取消收藏' : '收藏星球'}
                  on={saved}
                  click={() => toggleItem(id)}
                >
                  <Heart fill={saved ? 'currentColor' : 'none'} />
                </Round>
                <Round label="分享星球" click={share}>
                  <Link2 />
                </Round>
                <Round
                  label="调整外观"
                  click={() => {
                    setDraft(planet)
                    setDialog('tune')
                  }}
                >
                  <SlidersHorizontal />
                </Round>
              </div>
              <div className="underlinks">
                <button onClick={() => reset(duo)}>
                  <ArrowLeft />
                  重新创造
                </button>
                <button onClick={() => (!duo ? reset(true, true) : create(true))}>
                  {duo ? <Dices /> : <Pair />}
                  {duo ? '随机相遇' : '和朋友相遇'}
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <div className="palette" hidden={immersive} aria-label="星球外观">
        {duo && (
          <div className="select-body">
            {[0, 1].map((i) => (
              <button key={i} aria-pressed={active === i} onClick={() => select(i)}>
                {system[i]?.name || (i ? '星球 B' : '星球 A')}
              </button>
            ))}
          </div>
        )}
        <button type="button" aria-label="上一种星球" className="prev" onClick={() => step(-1)}>
          <ChevronLeft />
        </button>
        {worlds.map((world, i) => (
          <button
            key={world.id}
            type="button"
            title={world.name}
            aria-label={'切换到' + world.name}
            aria-pressed={i === kindIndex}
            className="world"
            onClick={() => pick(world.id)}
          >
            <img src={'/cosmos/icon-' + world.id + '.webp'} alt="" draggable="false" />
          </button>
        ))}
        <button type="button" aria-label="下一种星球" className="next" onClick={() => step(1)}>
          <ChevronRight />
        </button>
      </div>
      <Soundtrack power={power} toast={toast} hidden={immersive} />
      <button
        className="about-btn"
        hidden={immersive}
        onClick={() => setDialog('details')}
        aria-label="关于与操作说明"
      >
        <Ellipsis />
      </button>
      {immersive && (
        <div className="immersed-tools">
          <Round label={frozen ? '恢复自转' : '暂停自转'} click={() => setFrozen((v) => !v)}>
            {frozen ? <Play /> : <Pause />}
          </Round>
          <Round label="退出沉浸模式" click={() => setImmersive(false)}>
            <Shrink />
          </Round>
        </div>
      )}
      {dialog && (
        <Modal
          type={dialog}
          close={close}
          title={
            {
              download: '保存星球',
              library: '我的星系',
              details: '关于 LIFANG',
              share: '分享星球',
              tune: '调整外观',
              letter: '星际来信',
            }[dialog]
          }
        >
          {dialog === 'download' && <Poster system={system} camera={camera} />}
          {dialog === 'library' && (
            <Library items={items} choose={enter} remove={toggleItem} close={close} />
          )}
          {dialog === 'details' && (
            <div className="explanation">
              <p>
                输入一个名字，会从它的字符中算出一种星球。相同的名字总会遇见同一颗初始星球。你也可以先选中下方的一种外观，再给它命名。
              </p>
              <p>
                直接拖动星球可旋转，点一下拉近。用方向键也能旋转。双星模式下，选中 A 或 B
                可以分别调整外观。
              </p>
              <p>
                导入设备里的音乐，星球会跟着节拍呼吸。收藏只保存在当前浏览器里。分享链接含有名字和可选的留言，星球及观测数据均为虚构。
              </p>
              <a href="/radio.html">
                <Radio size={18} />
                打开立方电台 <ArrowUpRight size={17} />
              </a>
            </div>
          )}
          {dialog === 'letter' && (
            <div className="message">
              <Spark />
              <span>{byline}</span>
              <blockquote>{message}</blockquote>
              <p>{caption}</p>
              <button className="sun-button" onClick={share}>
                <Mail size={18} />
                写一封回信
              </button>
            </div>
          )}
          {dialog === 'share' && (
            <div className="share-form">
              <Mini system={system} size={304} />
              <h3>{byline}</h3>
              <label className="letter-box">
                <textarea
                  value={outgoing}
                  placeholder="给对方写一句话（可选）"
                  aria-label="星际留言"
                  maxLength={100}
                  rows={3}
                  onChange={(e) => {
                    setOutgoing(e.target.value)
                    setCopied(false)
                  }}
                />
                <small>{outgoing.length}/100</small>
              </label>
              <p>拿到链接的人都能看到名字和留言。音乐留在本机。</p>
              <input
                readOnly
                className="share-url"
                aria-label="星球链接"
                value={shareAddress(system, outgoing)}
                onFocus={(e) => e.target.select()}
              />
              <button className="sun-button" onClick={copy}>
                <Link2 size={18} />
                {copied ? '链接已复制' : '复制分享链接'}
              </button>
            </div>
          )}
          {dialog === 'tune' && draft && (
            <Tune
              value={draft}
              setValue={setDraft}
              apply={() => {
                update(draft)
                close()
              }}
            />
          )}
          {notice && (
            <div className="modal-toast" role="status">
              {notice}
            </div>
          )}
        </Modal>
      )}
      <div className="toast" role="status">
        {!dialog && notice}
      </div>
    </main>
  )
}
