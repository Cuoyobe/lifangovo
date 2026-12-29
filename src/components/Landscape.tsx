import { memo, useEffect, useRef } from 'react'
import { animate } from '../effects'
import { sceneUrl, thumbnailUrl, type Station } from '../stations'

export const Landscape = memo(function Landscape({
  station,
  motion,
}: {
  station: Station
  motion: boolean
}) {
  const background = useRef<HTMLDivElement>(null)
  const weather = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const holder = background.current!
    const image = new Image()
    image.alt = ''
    image.fetchPriority = 'high'
    const previous = holder.lastElementChild
    const ready = () => {
      if (!holder.isConnected) return
      holder.replaceChildren(...(previous ? [previous] : []), image)
      image.className = previous ? 'scene-image reveal' : 'scene-image'
      image.addEventListener('animationend', () => previous?.remove(), { once: true })
    }
    image.onload = ready
    image.onerror = () => {
      image.onerror = null
      image.src = thumbnailUrl(station.id)
    }
    image.src = sceneUrl(station.id)
    return () => {
      image.onload = null
      image.onerror = null
    }
  }, [station])
  useEffect(() => {
    if (motion && weather.current) return animate(weather.current, station)
  }, [station, motion])
  return (
    <div className="landscape" role="img" aria-label={station.alt}>
      <div className="frame">
        <div className="scene-images" ref={background} />
        <canvas ref={weather} aria-hidden="true" />
      </div>
      <div className="scrim" />
    </div>
  )
})
