import { useId } from 'react'
import { cn } from '@/lib/utils'
import { DRAWING } from './drawing'

/*
 * The colors of the drawing, each with its light and its dark value. They are whole class names,
 * because Tailwind reads them from this file.
 */
const COLORS = {
  wall: 'fill-[light-dark(#ece6d9,#2b2825)]',
  floor: 'fill-[light-dark(#d9cdb8,#37332e)]',
  baseboard: 'fill-[light-dark(#e3dccc,#24211f)]',
  floorLight: 'fill-[light-dark(#f8efdc,#443f38)]',
  skyTopStop: '[stop-color:light-dark(#e3ebe4,#17211e)]',
  skyBottomStop: '[stop-color:light-dark(#f9eedd,#26382f)]',
  halo: 'fill-[light-dark(#f8e0bd,#2e4138)]',
  sun: 'fill-[light-dark(#f3cb95,#efe4c6)]',
  farHill: 'fill-[light-dark(#b4cabd,#344d42)]',
  middleHill: 'fill-[light-dark(#8fb0a0,#2b4238)]',
  nearHill: 'fill-[light-dark(#6b9080,#23372f)]',
  wood: 'fill-[light-dark(#d6bb95,#8a715b)]',
  frame: 'stroke-[light-dark(#d6bb95,#8a715b)]',
  sillShadow: 'fill-[light-dark(#8f6f54,#665041)]',
  rod: 'fill-[light-dark(#a98667,#7d6350)]',
  cloth: 'fill-[light-dark(#dbe5dc,#40574c)]',
  fold: 'fill-[light-dark(#c6d5ca,#364a41)]',
  lightLeaf: 'fill-[light-dark(#7ea292,#7ea292)]',
  darkLeaf: 'fill-[light-dark(#4d7364,#5f8878)]',
  pot: 'fill-[light-dark(#cf7c62,#b8694f)]',
  potRim: 'fill-[light-dark(#b9654c,#9c5640)]',
}

const LEAVES = [
  {
    angle: -52,
    color: COLORS.lightLeaf,
    d: 'M0 0C-13 -25.9 -10.4 -59.2 0 -74C10.4 -59.2 13 -25.9 0 0Z',
  },
  {
    angle: -26,
    color: COLORS.darkLeaf,
    d: 'M0 0C-15 -36.4 -12 -83.2 0 -104C12 -83.2 15 -36.4 0 0Z',
  },
  { angle: 2, color: COLORS.lightLeaf, d: 'M0 0C-16 -42 -12.8 -96 0 -120C12.8 -96 16 -42 0 0Z' },
  { angle: 28, color: COLORS.darkLeaf, d: 'M0 0C-15 -34.3 -12 -78.4 0 -98C12 -78.4 15 -34.3 0 0Z' },
  {
    angle: 54,
    color: COLORS.lightLeaf,
    d: 'M0 0C-13 -24.5 -10.4 -56 0 -70C10.4 -56 13 -24.5 0 0Z',
  },
]

/**
 * The picture beside signing in and signing up, on computers: a window with curtains and a plant.
 * The window is always whole: the drawing shrinks to fit the space it gets, and the wall and the
 * floor fill the rest.
 */
export function AuthIllustration({ className }: { className?: string }) {
  // Ids are shared by the whole page.
  const id = useId()
  const sky = `${id}-sky`
  const glass = `${id}-glass`
  return (
    <svg
      viewBox={`0 ${DRAWING.bottom - DRAWING.height} ${DRAWING.width} ${DRAWING.height}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className={cn('size-full', className)}
    >
      <linearGradient id={sky} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="250">
        <stop className={COLORS.skyTopStop} />
        <stop offset="1" className={COLORS.skyBottomStop} />
      </linearGradient>
      <clipPath id={glass}>
        <rect width="300" height="340" rx="10" />
      </clipPath>
      <rect x="-800" y="-4000" width="2240" height="4800" className={COLORS.wall} />
      <rect x="-800" y="664" width="2240" height="136" className={COLORS.floor} />
      <rect x="-800" y="656" width="2240" height="10" className={COLORS.baseboard} />
      <path
        d="M66 720.6L275.9 720.6L198.4 810L-132.8 810ZM291.7 720.6L386.3 720.6L372.7 810L223.3 810Z"
        opacity=".8"
        className={COLORS.floorLight}
      />

      <g transform="translate(180 220)">
        <g clipPath={`url(#${glass})`}>
          <rect width="300" height="340" fill={`url(#${sky})`} />
          <circle cx="230" cy="62" r="51" opacity=".55" className={COLORS.halo} />
          <circle cx="230" cy="62" r="30" className={COLORS.sun} />
          <path
            d="M0 220C70 180 150 190 210 214S280 214 300 204V340H0Z"
            className={COLORS.farHill}
          />
          <path d="M0 262C80 286 170 226 300 262V340H0Z" className={COLORS.middleHill} />
          <path d="M0 312C110 276 210 306 300 296V340H0Z" className={COLORS.nearHill} />
        </g>
        <rect
          x="-7"
          y="-7"
          width="314"
          height="354"
          rx="16"
          fill="none"
          strokeWidth="14"
          className={COLORS.frame}
        />
        <rect x="145" width="10" height="340" className={COLORS.wood} />
        <rect y="112" width="300" height="10" className={COLORS.wood} />
        <rect x="-38" y="346" width="376" height="18" rx="6" className={COLORS.wood} />
        <rect
          x="-26"
          y="364"
          width="352"
          height="7"
          rx="3"
          opacity=".35"
          className={COLORS.sillShadow}
        />
      </g>

      <rect x="110" y="180" width="440" height="8" rx="4" className={COLORS.rod} />
      {[120, 468].map((x) => (
        <g key={x} transform={`translate(${x} 184)`}>
          <path
            d="M0 0H72V446C66 454 54 454 48 448C42 454 30 454 24 448C18 454 6 454 0 446Z"
            className={COLORS.cloth}
          />
          <rect x="20" width="8" height="449" rx="4" className={COLORS.fold} />
          <rect x="44" width="8" height="449" rx="4" className={COLORS.fold} />
        </g>
      ))}

      <g transform="translate(424 566) scale(.95)">
        {LEAVES.map(({ angle, color, d }) => (
          <path
            key={angle}
            transform={`translate(0 -46) rotate(${angle})`}
            d={d}
            className={color}
          />
        ))}
        <path
          d="M-30 -52H30L24 -6C23 -2 20 0 16 0H-16C-20 0 -23 -2 -24 -6Z"
          className={COLORS.pot}
        />
        <rect x="-34" y="-58" width="68" height="13" rx="5" className={COLORS.potRim} />
      </g>
    </svg>
  )
}
