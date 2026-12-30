import { useEffect, useRef, type ReactNode } from 'react'
import { X, ArrowRight, Dices, CircleDot, Sparkles } from 'lucide-react'
import { attributes, connection, createPlanet, parse, type Planet, type System } from './worlds'
import { Mini } from './Stage'
export function Mark() {
  return (
    <svg className="brand-symbol" viewBox="0 0 64 56" fill="none" aria-hidden="true">
      <g transform="rotate(-32 32 28)">
        <path
          d="M11 30a21 21 0 1 1 42 0Q32 35 11 30M12 35q20 5 40 0a21 21 0 0 1-40 0"
          fill="currentColor"
        />
        <path d="M12 22C-8 25 -3 36 32 36S72 25 52 22" stroke="currentColor" strokeWidth="2.3" />
      </g>
      <path d="M51 0Q52 9 60 10Q52 11 51 20Q50 11 42 10Q50 9 51 0" fill="currentColor" />
    </svg>
  )
}
export function Spark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className="spark" fill="currentColor">
      <path d="M20 0C21 16 24 19 40 20C24 21 21 24 20 40C19 24 16 21 0 20C16 19 19 16 20 0" />
    </svg>
  )
}
export function Title({ duo }: { duo: boolean }) {
  return (
    <h1 className="hero-title">
      <span>{duo ? '让两颗星' : '如果你是'}</span>
      <span>
        {duo ? '在此' : '一颗'}
        <em>
          {duo ? '相遇' : '星球'}
          <svg viewBox="0 0 300 136" aria-hidden="true" className="title-ring">
            <path
              d="M200 15 C309 -10 318 19 200 73 C117 112 21 132 9 116 C2 106 20 95 45 80"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              opacity=".78"
            />
            <path
              d="M255 22Q256 42 276 42Q256 43 255 63Q254 43 234 42Q254 42 255 22M274 11Q275 21 285 22Q275 23 274 33Q273 23 263 22Q273 21 274 11"
              fill="currentColor"
            />
          </svg>
        </em>
      </span>
    </h1>
  )
}
export function Round({
  label,
  children,
  click,
  on = false,
  extra = '',
}: {
  label: string
  children: ReactNode
  click: () => void
  on?: boolean
  extra?: string
}) {
  return (
    <button
      type="button"
      className={'round ' + extra + (on ? ' active' : '')}
      aria-label={label}
      title={label}
      onClick={click}
    >
      {children}
    </button>
  )
}
export function Modal({
  title,
  close,
  children,
  type,
}: {
  title: string
  close: () => void
  children: ReactNode
  type: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'dialog ' + type}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-inner">
        <header className="modal-top">
          <h2>{title}</h2>
          <Round label="关闭" click={close}>
            <X />
          </Round>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Tune({
  value,
  setValue,
  apply,
}: {
  value: Planet
  setValue: (v: Planet) => void
  apply: () => void
}) {
  return (
    <div className="tuner">
      <Mini system={[value]} size={368} />
      <h3>{value.name}</h3>
      <label htmlFor="hue">
        星球色相 <span>{value.hue}°</span>
      </label>
      <input
        id="hue"
        type="range"
        min="-180"
        max="180"
        value={value.hue}
        onChange={(e) => setValue({ ...value, hue: +e.target.value })}
      />
      <div className="row">
        <span>卫星数量</span>
        <div className="pill-set">
          {[0, 1, 2, 3].map((n) => (
            <button
              key={n}
              aria-pressed={value.moons === n}
              onClick={() => setValue({ ...value, moons: n })}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="row">
        <span>星环</span>
        <button
          className="switch"
          aria-label="星环"
          role="switch"
          aria-checked={value.rings}
          onClick={() => setValue({ ...value, rings: !value.rings })}
        >
          <i />
        </button>
      </div>
      <div className="tune-actions">
        <button
          className="basic"
          onClick={() =>
            setValue(createPlanet(value.name, value.kind, (value.variant + 1) % 10000))
          }
        >
          <Dices size={17} />
          换个造型
        </button>
        <button className="sun-button" onClick={apply}>
          应用 <ArrowRight size={17} />
        </button>
      </div>
    </div>
  )
}

export function Library({
  items,
  choose,
  remove,
  close,
}: {
  items: string[]
  choose: (s: System) => void
  remove: (id: string) => void
  close: () => void
}) {
  return items.length > 0 ? (
    <>
      <p className="note">共 {items.length} 个作品 · 保存在当前浏览器</p>
      <div className="collection">
        {items.map((id) => {
          const value = parse(id)!
          const name = value.map((x) => x.name).join(' × ')
          return (
            <div key={id} className="keepsake">
              <button onClick={() => choose(value)}>
                <Mini system={value} />
                <strong>{name}</strong>
                <small>
                  {value.length === 2 ? connection(value).title : attributes(value[0]).name}
                </small>
              </button>
              <Round label={'移除 ' + name} click={() => remove(id)}>
                <X />
              </Round>
            </div>
          )
        })}
      </div>
    </>
  ) : (
    <div className="empty">
      <CircleDot />
      <h3>这里还没有星球</h3>
      <p>生成星球后点一下爱心，它就会留在这里。</p>
      <button className="sun-button" onClick={close}>
        返回星空 <Sparkles size={18} />
      </button>
    </div>
  )
}
