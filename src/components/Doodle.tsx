import type { StationId } from '../stations'

const drawings: Record<StationId, string> = {
  coast:
    'M25 44Q22 28 38 22C58 15 71 37 60 52Q53 62 39 60Q26 57 25 44ZM10 38l8 1M18 16l8 8M37 3l2 10M62 7l-7 11M78 27l-9 4M78 51l-9-2M66 71l-7-9M41 76l1-8M17 63l6-6',
  rain: 'M14 44C0 26 21 17 29 23C36 1 65 5 64 29Q84 27 74 43Q71 48 60 47L19 46Q15 45 14 44ZM26 54l-8 11M43 55L32 73M58 55l-5 8',
  meadow:
    'M15 64Q41 58 50 33M28 58C9 29 42 22 69 8Q76 45 45 56Q36 60 28 58ZM42 45l2-13M49 37l12-3M17 25Q15 18 8 16M25 13L27 4',
  snow: 'M42 2l-1 75M31 10l11 10 9-10M30 68l11-10 10 10M8 21l66 38M10 34l14-4-3-14M61 63l-4-14 14-3M10 59l63-39M22 64l3-15-14-2M60 14l-3 15 14 2',
  train:
    'M49 5Q44 31 28 35Q44 38 48 57Q52 38 71 34Q51 29 49 5ZM5 42l20-18M13 63l18-17M26 70l11-12M68 6v14M61 13h14',
}
export function Doodle({ id }: { id: StationId }) {
  return (
    <svg className="doodle" viewBox="0 0 84 80" aria-hidden="true">
      <path
        d={drawings[id]}
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
