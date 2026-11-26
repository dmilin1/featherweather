// Hand-drawn flat icons in the goose's palette. Shapes are filled and stroked
// in the same color with round joins, which softens every corner the way the
// app icon's shapes are softened.
import type { ReactNode, SVGProps } from 'react'
import type { ItemIcon } from '../lib/wardrobe'
import type { NoteIcon } from '../lib/advice'
import type { Sky } from '../lib/weather'

const C = {
  cream: '#fbf1db',
  shade: '#ebdbbc',
  orange: '#fe8f0c',
  orangeDk: '#dc7300',
  red: '#d63328',
  redDk: '#a8241b',
  sage: '#86a670',
  sageDk: '#5f7f4b',
  brown: '#472a18',
  brownLt: '#7a4e30',
  blush: '#fbbd99',
  mustard: '#f0b545',
  mustardDk: '#c98d1f',
  denim: '#7d9cbf',
  denimDk: '#5b7a9e',
  camel: '#c98a4b',
  camelDk: '#a36a33',
}

/** filled shape with softened corners */
const Soft = ({ d, fill }: { d: string; fill: string }) => (
  <path d={d} fill={fill} stroke={fill} strokeWidth={2.5} strokeLinejoin="round" />
)
const Line = ({ d, color, w = 2 }: { d: string; color: string; w?: number }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
)

const TEE = 'M16 9 L10 12 L5 19 L10 23 L13 20 L13 40 L35 40 L35 20 L38 23 L43 19 L38 12 L32 9 Q24 14 16 9 Z'
const LONG = 'M16 9 L10 11 Q7 13 6 18 L4 36 L10 37 L13 22 L13 41 L35 41 L35 22 L38 37 L44 36 L42 18 Q41 13 38 11 L32 9 Q24 14 16 9 Z'
const LONGCOAT = 'M16 7 L10 9 Q7 11 6 16 L4 36 L10 37 L13 21 L12 44 L36 44 L35 21 L38 37 L44 36 L42 16 Q41 11 38 9 L32 7 Q24 12 16 7 Z'

const items: Record<ItemIcon, ReactNode> = {
  tank: (
    <>
      <Soft d="M17 7 L17 13 Q15 18 14 21 L14 40 L34 40 L34 21 Q33 18 31 13 L31 7 L28 7 Q24 16 20 7 Z" fill={C.blush} />
      <Line d="M20 7.5 Q24 15 28 7.5" color="#e9a07c" />
    </>
  ),
  tee: (
    <>
      <Soft d={TEE} fill={C.orange} />
      <Line d="M18 10 Q24 14.5 30 10" color={C.orangeDk} />
    </>
  ),
  longsleeve: (
    <>
      <Soft d={LONG} fill={C.sage} />
      <Line d="M18 10 Q24 14.5 30 10" color={C.sageDk} />
    </>
  ),
  sweater: (
    <>
      <Soft d={LONG} fill={C.red} />
      <Line d="M17.5 10 Q24 15.5 30.5 10" color={C.redDk} w={2.5} />
      <Line d="M14 37 L34 37" color={C.redDk} />
      <Line d="M5 33 L10.5 34 M43 33 L37.5 34" color={C.redDk} />
      <Line d="M20 22 L22 25 L24 22 L26 25 L28 22" color={C.cream} />
    </>
  ),
  dress: (
    <>
      <Soft d="M19 6 L19 12 Q17 16 18 20 L10 41 L38 41 L30 20 Q31 16 29 12 L29 6 L26.5 6 Q24 11 21.5 6 Z" fill={C.mustard} />
      <Line d="M18.5 20 L29.5 20" color={C.mustardDk} w={2.5} />
      <circle cx="20" cy="30" r="1.4" fill={C.cream} />
      <circle cx="27" cy="34" r="1.4" fill={C.cream} />
      <circle cx="25" cy="26" r="1.4" fill={C.cream} />
    </>
  ),
  shorts: (
    <>
      <Soft d="M12 11 L36 11 L39 34 L27 35 L24 23 L21 35 L9 34 Z" fill={C.denim} />
      <Line d="M12 15 L36 15" color={C.denimDk} />
      <Line d="M24 15 L24 22" color={C.denimDk} />
    </>
  ),
  pants: (
    <>
      <Soft d="M14 6 L34 6 L37 42 L27 42 L24 18 L21 42 L11 42 Z" fill={C.denim} />
      <Line d="M14 10 L34 10" color={C.denimDk} />
      <Line d="M24 10 L24 17" color={C.denimDk} />
    </>
  ),
  skirt: (
    <>
      <Soft d="M15 10 L33 10 L40 37 Q24 41 8 37 Z" fill={C.sage} />
      <Line d="M15 14 L33 14" color={C.sageDk} />
      <Line d="M20 16 L16 38 M24 16 L24 39 M28 16 L32 38" color={C.sageDk} w={1.5} />
    </>
  ),
  cardigan: (
    <>
      <Soft d={LONG} fill={C.mustard} />
      <Line d="M18 10 L24 22 L30 10" color={C.mustardDk} />
      <Line d="M24 22 L24 41" color={C.mustardDk} />
      <circle cx="26.5" cy="27" r="1.3" fill={C.brown} />
      <circle cx="26.5" cy="33" r="1.3" fill={C.brown} />
    </>
  ),
  jacket: (
    <>
      <Soft d={LONG} fill={C.denim} />
      <Soft d="M16 9 L20 16 L24 13 L28 16 L32 9 Q24 13 16 9 Z" fill={C.denimDk} />
      <Line d="M24 14 L24 41" color={C.denimDk} />
      <Line d="M16 24 L21 24 M27 24 L32 24" color={C.denimDk} />
    </>
  ),
  coat: (
    <>
      <Soft d={LONGCOAT} fill={C.camel} />
      <Soft d="M16 7 L21 17 L24 14 L27 17 L32 7 Q24 11 16 7 Z" fill={C.camelDk} />
      <Line d="M24 15 L24 44" color={C.camelDk} />
      <Line d="M21 22 L21 22.1 M21 29 L21 29.1 M27 22 L27 22.1 M27 29 L27 29.1" color={C.brown} w={3} />
    </>
  ),
  raincoat: (
    <>
      <Soft d={LONGCOAT} fill={C.mustard} />
      <Soft d="M16 8 Q16 1 24 1 Q32 1 32 8 Q24 13 16 8 Z" fill={C.mustardDk} />
      <Line d="M24 12 L24 44" color={C.mustardDk} />
      <Line d="M15 30 L20 30 M28 30 L33 30" color={C.mustardDk} />
    </>
  ),
  sneaker: (
    <>
      <Soft d="M5 31 Q5 23 11 22 L19 21 Q23 16 30 18 L36 24 Q43 26 43 32 L43 33 L5 33 Z" fill={C.red} />
      <Soft d="M4 33 L44 33 L44 36 Q44 38 42 38 L6 38 Q4 38 4 36 Z" fill={C.cream} />
      <Line d="M22 21 L25 25 M25.5 19.5 L28.5 23.5" color={C.cream} />
    </>
  ),
  boot: (
    <>
      <Soft d="M15 6 L29 6 L29 27 Q39 28 41 34 L41 37 L15 37 Z" fill={C.brownLt} />
      <Soft d="M14 37 L42 37 L42 40 Q42 41 41 41 L15 41 Q14 41 14 40 Z" fill={C.brown} />
      <Line d="M15 11 L29 11" color={C.brown} />
    </>
  ),
  sandal: (
    <>
      <Soft d="M5 34 Q5 30 10 30 L38 30 Q43 30 43 34 Q43 37 38 37 L10 37 Q5 37 5 34 Z" fill={C.camel} />
      <Line d="M14 30 Q18 21 24 21 Q30 21 33 30" color={C.orange} w={3.5} />
      <Line d="M22 21 L26 30" color={C.orange} w={3} />
    </>
  ),
  rainboot: (
    <>
      <Soft d="M14 4 L29 4 L29 26 Q39 27 41 33 L41 37 L14 37 Z" fill={C.mustard} />
      <Soft d="M13 37 L42 37 L42 40 Q42 41 41 41 L14 41 Q13 41 13 40 Z" fill={C.mustardDk} />
      <Line d="M14 9 L29 9" color={C.mustardDk} w={2.5} />
    </>
  ),
  umbrella: (
    <>
      <Line d="M24 23 L24 38 Q24 42 20.5 42 Q17.5 42 17.5 39" color={C.brown} w={2.5} />
      <Soft d="M5 24 Q24 1 43 24 Q38.5 20.5 33.5 24 Q28.75 20.5 24 24 Q19.25 20.5 14.5 24 Q9.5 20.5 5 24 Z" fill={C.red} />
      <Line d="M24 6 Q20 13 19.25 22 M24 6 Q28 13 28.75 22" color={C.redDk} w={1.5} />
    </>
  ),
  sunglasses: (
    <>
      <Line d="M4 19 L8 18 M44 19 L40 18" color={C.brown} />
      <Soft d="M7 18 L21 18 Q22 29 14 29 Q7 29 7 18 Z" fill={C.brown} />
      <Soft d="M27 18 L41 18 Q41 29 34 29 Q26 29 27 18 Z" fill={C.brown} />
      <Line d="M21 20 Q24 18 27 20" color={C.brown} />
      <Line d="M10 21 L12 23" color={C.brownLt} />
      <Line d="M30 21 L32 23" color={C.brownLt} />
    </>
  ),
  sunhat: (
    <>
      <ellipse cx="24" cy="30" rx="20" ry="7" fill={C.mustard} />
      <Soft d="M14 29 Q14 14 24 14 Q34 14 34 29 Z" fill={C.mustard} />
      <Soft d="M14.3 25 L33.7 25 L34 29 L14 29 Z" fill={C.red} />
    </>
  ),
  beanie: (
    <>
      <circle cx="24" cy="8" r="4.5" fill={C.cream} />
      <Soft d="M9 32 Q9 11 24 11 Q39 11 39 32 Z" fill={C.red} />
      <Soft d="M7 31 L41 31 L41 38 L7 38 Z" fill={C.cream} />
      <Line d="M12 32 L12 37 M17 32 L17 37 M22 32 L22 37 M27 32 L27 37 M32 32 L32 37 M37 32 L37 37" color={C.shade} w={1.5} />
    </>
  ),
  scarf: (
    <>
      <Soft d="M10 12 Q24 21 38 12 L38 19 Q24 28 10 19 Z" fill={C.red} />
      <Soft d="M28 20 L35 19 L37 38 L30 39 Z" fill={C.redDk} />
      <Line d="M31 39 L31 43 M33.5 38.7 L33.8 42.5 M36 38.4 L36.6 42" color={C.redDk} />
    </>
  ),
  gloves: (
    <>
      <Soft d="M16 34 L16 18 Q16 10 24 10 Q32 10 32 18 L32 34 Z" fill={C.sage} />
      <Soft d="M12 24 Q10 18 14 17 Q17 17 17 22 L17 28 Z" fill={C.sage} />
      <Soft d="M15 34 L33 34 L33 41 L15 41 Z" fill={C.cream} />
    </>
  ),
  sunscreen: (
    <>
      <Soft d="M16 8 L32 8 L30 36 L18 36 Z" fill={C.orange} />
      <Soft d="M18 36 L30 36 L30 42 L18 42 Z" fill={C.brown} />
      <circle cx="24" cy="20" r="4" fill={C.cream} />
    </>
  ),
  water: (
    <>
      <Soft d="M20 4 L28 4 L28 9 L20 9 Z" fill={C.brown} />
      <Soft d="M17 13 Q17 9 21 9 L27 9 Q31 9 31 13 L31 42 L17 42 Z" fill={C.denim} />
      <Line d="M17.5 22 L30.5 22 M17.5 33 L30.5 33" color={C.denimDk} />
    </>
  ),
  lipbalm: (
    <>
      <Soft d="M19 8 Q19 4 24 4 Q29 4 29 8 L29 18 L19 18 Z" fill={C.red} />
      <Soft d="M17 18 L31 18 L31 43 L17 43 Z" fill={C.blush} />
      <Line d="M17.5 23 L30.5 23" color="#e9a07c" />
    </>
  ),
  hairtie: (
    <>
      <circle cx="24" cy="24" r="12" fill="none" stroke={C.red} strokeWidth={7} />
      <Line d="M14 16 Q16 18 15 21 M34 16 Q31 18 33 21 M17 34 Q20 31 22 35 M31 34 Q28 32 27 35" color={C.redDk} w={1.5} />
    </>
  ),
  socks: (
    <>
      <Soft d="M16 4 L28 4 L28 28 Q38 29 39 36 Q40 42 33 42 L20 42 Q15 42 15 37 Z" fill={C.red} />
      <Line d="M16 9 L28 9 M16 15 L28 15" color={C.cream} w={2.5} />
      <Soft d="M30 40 Q38 41 38 36" fill={C.redDk} />
    </>
  ),
}

// ----------------------------------------------------------- weather --

const sun = (cx: number, cy: number, r: number) => (
  <g>
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4
      return (
        <line
          key={i}
          x1={cx + Math.cos(a) * (r + 3)}
          y1={cy + Math.sin(a) * (r + 3)}
          x2={cx + Math.cos(a) * (r + 6.5)}
          y2={cy + Math.sin(a) * (r + 6.5)}
          stroke={C.orange}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      )
    })}
    <circle cx={cx} cy={cy} r={r} fill={C.orange} />
  </g>
)
const moon = (fill = C.mustard) => (
  <path d="M28 8 Q16 10 16 22 Q16 34 29 36 Q20 40 13 34 Q6 28 8 18 Q11 7 22 6 Q26 6 28 8 Z" fill={fill} />
)
const cloud = (fill = C.cream, y = 0) => (
  <g transform={`translate(0 ${y})`}>
    <path
      d="M12 34 Q5 34 5 28 Q5 22 12 22 Q13 14 21 14 Q28 14 30 20 Q32 18 35 18 Q42 18 42 26 Q44 34 36 34 Z"
      fill={fill}
      stroke="#c9b48f"
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
    <path d="M9 31 Q11 34 15 34 L36 34 Q40 34 41.5 30" fill="none" stroke={C.shade} strokeWidth={2.5} strokeLinecap="round" />
  </g>
)
const drops = (color: string, small = false) => (
  <g fill={color}>
    {[14, 24, 34].map((x, i) => (
      <path key={x} d={`M${x - (i % 2)} ${38 + (i % 2) * 2} q-2 3 0 5 q2 -2 0 -5 Z`} transform={small ? '' : `scale(1)`} stroke={color} strokeWidth={small ? 1.5 : 2.2} strokeLinejoin="round" />
    ))}
  </g>
)

export type GlyphName = Sky | 'night' | 'partlyNight' | 'wind' | 'drop' | 'dry' | 'thermo' | 'hot' | 'chair' | 'feet' | 'house'

const glyphs: Record<GlyphName, ReactNode> = {
  clear: sun(24, 24, 9),
  night: moon(),
  partly: (
    <>
      {sun(19, 18, 7)}
      {cloud(C.cream, 6)}
    </>
  ),
  partlyNight: (
    <>
      <g transform="translate(6 -2) scale(0.8)">{moon()}</g>
      {cloud(C.cream, 6)}
    </>
  ),
  cloudy: cloud(C.cream, 2),
  fog: (
    <>
      {cloud(C.cream, -4)}
      <Line d="M8 37 L30 37 M14 42 L40 42" color="#c9b48f" w={2.6} />
    </>
  ),
  drizzle: (
    <>
      {cloud(C.cream, -6)}
      {drops('#a9c6e0', true)}
    </>
  ),
  rain: (
    <>
      {cloud(C.cream, -6)}
      {drops('#8fb4d9')}
    </>
  ),
  snow: (
    <>
      {cloud(C.cream, -6)}
      <g fill="#ffffff" stroke="#c9b48f" strokeWidth={1.2}>
        <circle cx="14" cy="38" r="2.2" />
        <circle cx="24" cy="42" r="2.2" />
        <circle cx="34" cy="38" r="2.2" />
      </g>
    </>
  ),
  storm: (
    <>
      {cloud(C.cream, -6)}
      <Soft d="M25 29 L18 39 L23 39 L20 46 L29 35 L24 35 L27 29 Z" fill={C.mustard} />
    </>
  ),
  wind: (
    <>
      <Line d="M5 20 Q16 14 26 19 Q33 23 37 17 Q40 11 34 10 Q30 10 31 14" color={C.cream} w={3} />
      <Line d="M9 30 Q17 26 25 30 Q31 33 36 29" color={C.cream} w={3} />
    </>
  ),
  drop: <Soft d="M24 7 Q14 21 14 28 Q14 38 24 38 Q34 38 34 28 Q34 21 24 7 Z" fill={C.cream} />,
  dry: (
    <>
      <Soft d="M24 7 Q14 21 14 28 Q14 38 24 38 Q34 38 34 28 Q34 21 24 7 Z" fill={C.cream} />
      <Line d="M10 40 L38 8" color={C.red} w={3} />
    </>
  ),
  thermo: (
    <>
      <Soft d="M20 30 L20 9 Q20 5 24 5 Q28 5 28 9 L28 30 Q32 33 32 37 Q32 43 24 43 Q16 43 16 37 Q16 33 20 30 Z" fill={C.cream} />
      <circle cx="24" cy="37" r="4" fill={C.red} />
      <Line d="M24 34 L24 18" color={C.red} w={3} />
      <Line d="M24 15 L24 10" color={C.denim} w={3} />
    </>
  ),
  hot: (
    <>
      <Soft d="M20 30 L20 9 Q20 5 24 5 Q28 5 28 9 L28 30 Q32 33 32 37 Q32 43 24 43 Q16 43 16 37 Q16 33 20 30 Z" fill={C.cream} />
      <circle cx="24" cy="37" r="4" fill={C.red} />
      <Line d="M24 34 L24 10" color={C.red} w={3} />
    </>
  ),
  chair: (
    <>
      <Soft d="M12 8 L18 8 L18 26 L36 26 L36 31 L12 31 Z" fill={C.cream} />
      <Line d="M14 31 L14 42 M34 31 L34 42" color={C.cream} w={3} />
    </>
  ),
  feet: (
    <g transform="rotate(-12 24 24)">
      <path d="M24 22 L11 37 Q17 33 24 39 Q31 33 37 37 Z" fill={C.orange} stroke={C.orange} strokeWidth={2} strokeLinejoin="round" />
      <Line d="M24 8 L24 22 M24 22 L11 37 M24 22 L24 40 M24 22 L37 37" color={C.orange} w={4} />
    </g>
  ),
  house: (
    <>
      <Soft d="M8 22 L24 9 L40 22 L36 22 L36 40 L12 40 L12 22 Z" fill={C.cream} />
      <Soft d="M21 30 L27 30 L27 40 L21 40 Z" fill={C.red} />
    </>
  ),
}

const noteGlyph: Record<NoteIcon, GlyphName> = {
  rain: 'rain',
  wind: 'wind',
  sun: 'clear',
  humid: 'drop',
  dry: 'dry',
  swing: 'thermo',
  moon: 'night',
  still: 'chair',
  moving: 'feet',
  indoor: 'house',
  fog: 'fog',
  storm: 'storm',
  snow: 'snow',
  heat: 'hot',
}

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number }

function Svg({ size = 40, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" {...rest}>
      {children}
    </svg>
  )
}

export const ItemIconSvg = ({ name, ...p }: IconProps & { name: ItemIcon }) => <Svg {...p}>{items[name]}</Svg>
export const Glyph = ({ name, ...p }: IconProps & { name: GlyphName }) => <Svg {...p}>{glyphs[name]}</Svg>
export const NoteGlyph = ({ name, ...p }: IconProps & { name: NoteIcon }) => <Glyph name={noteGlyph[name]} {...p} />

/** Picks the right sky glyph for an hour, swapping in moons after dark. */
export function skyGlyph(sky: Sky, isDay: boolean): GlyphName {
  if (!isDay && sky === 'clear') return 'night'
  if (!isDay && sky === 'partly') return 'partlyNight'
  return sky
}

// ---------------------------------------------------------------- UI --

/** A little feather — the settings button. */
export const FeatherIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M38 6 Q20 8 13 24 Q9 33 12 38 Q19 41 27 34 Q40 22 38 6 Z" fill={C.cream} />
    <Line d="M36 9 Q24 22 8 43" color={C.shade} w={2} />
    <Line d="M24 18 L30 19 M19 25 L26 27 M15 31 L21 33" color={C.shade} w={1.5} />
  </Svg>
)

export const PinIcon = (p: IconProps) => (
  <Svg {...p}>
    <Soft d="M24 44 Q10 28 10 19 Q10 6 24 6 Q38 6 38 19 Q38 28 24 44 Z" fill={C.red} />
    <circle cx="24" cy="19" r="5" fill={C.cream} />
  </Svg>
)

export const RefreshIcon = (p: IconProps) => (
  <Svg {...p}>
    <Line d="M38 20 Q35 9 24 9 Q12 9 10 21" color="currentColor" w={4} />
    <Line d="M10 28 Q13 39 24 39 Q36 39 38 27" color="currentColor" w={4} />
    <Soft d="M40 11 L40 21 L30 21 Z" fill="currentColor" />
    <Soft d="M8 37 L8 27 L18 27 Z" fill="currentColor" />
  </Svg>
)
