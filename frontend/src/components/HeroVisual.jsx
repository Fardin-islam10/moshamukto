import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, RotateCcw } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

// An illustrated map of an invented Dhaka neighbourhood after rain. Standing
// water is pinned in five different places, one for each site type a resident
// can report. Tapping a pin clears the water and says how to keep it away.
//
// The drawing is plain SVG (no library, no image download) and is hidden from
// screen readers. Real <button>s sit on top of it, so it works with touch, a
// keyboard and a screen reader. Colours and motion are in index.css.

/* ── The map grid ─────────────────────────────────────────────────────────
   City blocks on a tilted (isometric) grid. Block (i, j) has its centre at
   at(i, j); dx and dy move along its two streets, z is height. */
const UNIT = 34
const PERIOD = 6.4 // one block plus one street
const HALF = 2.65 // half the width of a block

function at(i, j, dx = 0, dy = 0, z = 0) {
  const x = i * PERIOD + dx
  const y = j * PERIOD + dy
  return [900 + (x - y) * UNIT * 0.866, 60 + (x + y) * UNIT * 0.5 - z * UNIT]
}
const points = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const line = (a, b) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`

// pos: base of the object. pin: tip of its map pin. hit: size of its button,
// centred a little above pos.
const SPOTS = {
  rooftop: { pos: at(1, 1, 0.1, 0.2, 3), scale: 0.62, pin: [0, -6], hit: [170, 120] },
  tyre: { pos: at(1, 2, 1.35, 1.35), scale: 0.62, pin: [0, -16], hit: [150, 120] },
  construction: { pos: at(2, 1, 1.6, 1.6), scale: 0.6, pin: [0, -24], hit: [160, 120] },
  drain: { pos: at(2, 2, 0.3, HALF + 0.42), scale: 1, pin: [0, -4], hit: [170, 120] },
  container: { pos: at(1, 3, 1.9, 1.1), scale: 0.6, pin: [0, -88], hit: [120, 150] },
}
const KEYS = Object.keys(SPOTS)

// The part of the map that is shown: [x, y, width, height]. A phone gets a
// closer view, so that the pins stay big enough to tap.
const WIDE = [0, 0, 1440, 640]
const NARROW = [420, 96, 780, 540]

function useIsWide() {
  const query = '(min-width: 768px)'
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setWide(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return wide
}

export default function HeroVisual() {
  const { t, formatNumber } = useTranslation()
  const [left, top, width, height] = useIsWide() ? WIDE : NARROW
  const [cleared, setCleared] = useState([]) // in the order they were tapped
  const last = cleared.at(-1)
  const remaining = KEYS.length - cleared.length

  return (
    <div className="lg:contents">
      <div
        className="relative lg:absolute lg:bottom-14 lg:left-1/2 lg:w-[max(100%,1280px)] lg:-translate-x-1/2"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <svg viewBox={`${left} ${top} ${width} ${height}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <Ground />
          <Neighbourhood isDry={(spot) => cleared.includes(spot)} />
          {KEYS.map((spot) => (
            <Pin key={spot} spot={spot} isCleared={cleared.includes(spot)} />
          ))}
          <Rain width={1440} height={640} />
        </svg>

        <div role="group" aria-label={t('home.scene.label')}>
          {KEYS.map((spot) => {
            const { pos, pin, hit } = SPOTS[spot]
            const isCleared = cleared.includes(spot)
            return (
              <button
                key={spot}
                type="button"
                aria-pressed={isCleared}
                aria-label={t(isCleared ? 'home.scene.dry' : 'home.scene.empty', { site: t(`siteType.${spot}`) })}
                onClick={() => !isCleared && setCleared((list) => [...list, spot])}
                className={`absolute rounded-2xl ${isCleared ? 'cursor-default' : 'cursor-pointer'}`}
                style={{
                  left: `${((pos[0] - hit[0] / 2 - left) / width) * 100}%`,
                  top: `${((pos[1] + pin[1] - 62 - top) / height) * 100}%`,
                  width: `${(hit[0] / width) * 100}%`,
                  height: `${(hit[1] / height) * 100}%`,
                }}
              />
            )
          })}
        </div>
      </div>

      {/* What was cleared, and how to keep it dry. */}
      <div className="relative bg-navy-950 text-white lg:absolute lg:inset-x-0 lg:bottom-0">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:min-h-14 sm:px-6 sm:py-2">
          <p aria-live="polite" className="flex-1 basis-60 font-medium">
            {remaining === 0 ? t('home.scene.done') : last ? t(`home.scene.found.${last}`) : t('home.scene.start')}
          </p>
          {remaining === 0 ? (
            <div className="flex items-center gap-2">
              <Link to="/report" className="btn-primary">
                <Camera className="h-4 w-4" aria-hidden="true" />
                {t('home.ctaReport')}
              </Link>
              <button type="button" onClick={() => setCleared([])} className="btn text-slate-300 hover:bg-white/10">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t('home.scene.again')}
              </button>
            </div>
          ) : (
            <p className="text-slate-300">{t('home.scene.left', { count: formatNumber(remaining) })}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function Pin({ spot, isCleared }) {
  const { pos, pin } = SPOTS[spot]
  return (
    <g transform={`translate(${pos[0]} ${pos[1] + pin[1]})`}>
      <g className="map-pin">
        <path d="M0 0 C-6 -14 -23 -22 -23 -41 A23 23 0 0 1 23 -41 C23 -22 6 -14 0 0Z" fill={isCleared ? '#15803d' : '#c53030'} stroke="#fff" strokeWidth="3" />
        {isCleared ? (
          <path d="M-10 -41 l7 7 l13 -14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M0 -55 C5 -46 10 -42 10 -36 A10 10 0 0 1 -10 -36 C-10 -42 -5 -46 0 -55Z" fill="#fff" />
        )}
      </g>
    </g>
  )
}

/* ── Water-holding objects, drawn around (0, 0), the middle of their base. ── */

function Ripple({ cx, cy, rx, ry }) {
  return <ellipse className="roof-ripple" cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#fff" strokeWidth="2.5" />
}

export function Drum() {
  return (
    <g>
      <ellipse cx="4" cy="2" rx="66" ry="15" className="roof-shadow" />
      <path d="M-54 -140 C-59 -95 -59 -45 -54 -4 A54 13 0 0 0 54 -4 C59 -45 59 -95 54 -140Z" fill="#1f6fb2" />
      <path d="M20 -128 C24 -90 24 -40 20 8 A54 13 0 0 0 54 -4 C59 -45 59 -95 54 -140Z" fill="#195b93" />
      <path d="M-57 -98 A57 13 0 0 0 57 -98 M-57 -50 A57 13 0 0 0 57 -50" fill="none" stroke="#144b7a" strokeWidth="6" />
      <ellipse cy="-140" rx="54" ry="15" fill="#3c8bcd" />
      <ellipse cy="-139" rx="46" ry="11" fill="#0f3a5f" />
      <g className="roof-water">
        <ellipse cy="-138" rx="45" ry="10" fill="#2cc4b4" />
        <path d="M-28 -141 h22 M4 -136 h16" stroke="#bff3ec" strokeWidth="2.5" strokeLinecap="round" />
        <Ripple cx={0} cy={-138} rx={24} ry={5} />
      </g>
    </g>
  )
}

function Tyre() {
  return (
    <g>
      <ellipse cx="4" cy="26" rx="102" ry="26" className="roof-shadow" />
      <path d="M-94 -14 V10 A94 34 0 0 0 94 10 V-14Z" fill="#161e2b" />
      <path d="M-80 14 v17 M-58 22 v19 M-32 28 v18 M-4 30 v18 M24 29 v18 M50 24 v19 M74 16 v18" stroke="#2f3d52" strokeWidth="6" />
      <ellipse cy="-14" rx="94" ry="34" fill="#2b394e" />
      <ellipse cy="-14" rx="76" ry="26" fill="none" stroke="#42536c" strokeWidth="3" />
      <ellipse cy="-12" rx="52" ry="17" fill="#0b1220" />
      <g className="roof-water">
        <ellipse cy="-9" rx="47" ry="13" fill="#2cc4b4" />
        <path d="M-30 -11 h20 M8 -5 h18" stroke="#bff3ec" strokeWidth="2.5" strokeLinecap="round" />
        <Ripple cx={0} cy={-9} rx={26} ry={7} />
      </g>
    </g>
  )
}

function Puddle() {
  return (
    <g>
      <path d="M-100 2 C-96 -18 -50 -12 -24 -19 C10 -28 40 -14 66 -16 C96 -18 112 0 88 12 C60 25 24 15 -8 21 C-48 28 -104 22 -100 2Z" className="roof-damp" />
      <g className="roof-water">
        <path d="M-90 1 C-86 -14 -46 -8 -22 -15 C10 -23 38 -10 62 -12 C86 -14 100 0 80 9 C56 20 22 11 -8 17 C-46 23 -94 17 -90 1Z" fill="#2cc4b4" />
        <path d="M-60 -2 h34 M10 -9 h26 M30 6 h22" stroke="#bff3ec" strokeWidth="2.5" strokeLinecap="round" />
        <Ripple cx={-6} cy={1} rx={34} ry={8} />
      </g>
    </g>
  )
}

function MixingTray() {
  return (
    <g>
      <ellipse cx="2" cy="26" rx="112" ry="17" className="roof-shadow" />
      <path d="M-104 -16 L-84 26 H84 L104 -16Z" fill="#7d8a94" />
      <path d="M-104 -16 L-84 26 H84 L90 13 H-80 L-94 -16Z" fill="#69757f" />
      <path d="M-104 -16 L-82 -36 H82 L104 -16Z" fill="#a5b0b8" />
      <path d="M-90 -18 L-74 -32 H74 L90 -18Z" fill="#4a555f" />
      <g className="roof-water">
        <path d="M-90 -18 L-74 -32 H74 L90 -18Z" fill="#2cc4b4" />
        <path d="M-52 -27 h26 M10 -23 h30" stroke="#bff3ec" strokeWidth="2.5" strokeLinecap="round" />
        <Ripple cx={0} cy={-25} rx={26} ry={4.5} />
      </g>
      {/* trowel left on the edge */}
      <path d="M58 -34 l34 -24" stroke="#8a4a2a" strokeWidth="7" strokeLinecap="round" />
      <path d="M28 -22 l30 -14 l8 10Z" fill="#dfe6ea" />
    </g>
  )
}

/* ── The map ─────────────────────────────────────────────────────────────── */

const PARKS = ['0,1', '2,0', '0,4', '3,2']

function Ground() {
  const blocks = []
  for (let i = -3; i <= 6; i++) for (let j = -3; j <= 7; j++) blocks.push([i, j])
  return (
    <g>
      {blocks.map(([i, j]) => (
        <polygon
          key={`${i},${j}`}
          points={points([at(i, j, -HALF, -HALF), at(i, j, HALF, -HALF), at(i, j, HALF, HALF), at(i, j, -HALF, HALF)])}
          className={PARKS.includes(`${i},${j}`) ? 'map-park' : 'map-block'}
        />
      ))}
      <path d="M1250 -40 C1270 60 1420 110 1390 230 S1500 400 1470 560" fill="none" className="map-river" strokeWidth="96" />
    </g>
  )
}

// A building: x0, y0 is its back corner inside the block.
function Building({ block, x0, y0, w, d, h, colour, floors = Math.round(h / 0.85) }) {
  const c = (dx, dy, z) => at(...block, x0 + dx, y0 + dy, z)
  const rows = Array.from({ length: floors }, (_, n) => (h / floors) * (n + 0.52))
  return (
    <g>
      <polygon points={points([c(0, d, 0), c(w, d, 0), c(w, d, h), c(0, d, h)])} fill={colour} />
      <polygon points={points([c(w, 0, 0), c(w, d, 0), c(w, d, h), c(w, 0, h)])} fill={colour} />
      <polygon points={points([c(w, 0, 0), c(w, d, 0), c(w, d, h), c(w, 0, h)])} fill="#0b1220" opacity="0.2" />
      {rows.map((z) => (
        <g key={z} stroke="#0b1220" strokeOpacity="0.32" strokeWidth="11" strokeDasharray="11 10" fill="none">
          <path d={line(c(0.3, d, z), c(w - 0.25, d, z))} />
          <path d={line(c(w, d - 0.3, z), c(w, 0.25, z))} />
        </g>
      ))}
      <polygon points={points([c(0, 0, h), c(w, 0, h), c(w, d, h), c(0, d, h)])} fill={colour} />
      <polygon points={points([c(0, 0, h), c(w, 0, h), c(w, d, h), c(0, d, h)])} fill="#fff" opacity="0.45" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
    </g>
  )
}

function Tree({ block, dx, dy, size = 1 }) {
  const [x, y] = at(...block, dx, dy)
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx="3" cy="1" rx="20" ry="7" className="roof-shadow" />
      <path d="M0 0 V-24" stroke="#7a5233" strokeWidth="6" />
      <circle cy="-40" r="22" fill="#3f8f5c" />
      <circle cx="-7" cy="-46" r="12" fill="#58a873" />
    </g>
  )
}

// A one-storey home with a corrugated tin roof.
function TinHouse({ block, x0, y0, w, d }) {
  const c = (dx, dy, z) => at(...block, x0 + dx, y0 + dy, z)
  const h = 1.15
  const ridge = 2
  const ribs = Array.from({ length: 9 }, (_, n) => (w / 10) * (n + 1))
  return (
    <g>
      <polygon points={points([c(0, d, 0), c(w, d, 0), c(w, d, h), c(0, d, h)])} fill="#e9c27a" />
      <polygon points={points([c(w, 0, 0), c(w, d, 0), c(w, d, h), c(w, d / 2, ridge), c(w, 0, h)])} fill="#c99c55" />
      <polygon points={points([c(0.9, d, 0), c(1.5, d, 0), c(1.5, d, 0.85), c(0.9, d, 0.85)])} fill="#1f6fb2" />
      <polygon points={points([c(2.1, d, 0.4), c(2.8, d, 0.4), c(2.8, d, 0.85), c(2.1, d, 0.85)])} fill="#5b3d20" />
      <polygon points={points([c(-0.15, d + 0.3, h - 0.2), c(w + 0.15, d + 0.3, h - 0.2), c(w + 0.15, d / 2, ridge), c(-0.15, d / 2, ridge)])} fill="#b5c3cb" />
      <path d={ribs.map((x) => line(c(x, d + 0.3, h - 0.2), c(x, d / 2, ridge))).join(' ')} stroke="#8fa1ac" strokeWidth="2.5" />
    </g>
  )
}

// A roadside tyre shop with an awning and a stack of tyres.
function TyreShop({ block }) {
  const c = (dx, dy, z) => at(...block, -2.3 + dx, -2.1 + dy, z)
  const w = 3.9
  const d = 2
  const stripes = [0, 1, 2, 3, 4, 5]
  const [sx, sy] = at(...block, -1.5, 1.4)
  return (
    <g>
      <Building block={block} x0={-2.3} y0={-2.1} w={w} d={d} h={1.5} colour="#e7a48f" floors={0} />
      <polygon points={points([c(0.3, d, 0), c(w - 0.3, d, 0), c(w - 0.3, d, 0.95), c(0.3, d, 0.95)])} fill="#33261f" />
      {stripes.map((n) => (
        <polygon
          key={n}
          points={points([c((w / 6) * n, d, 1.35), c((w / 6) * (n + 1), d, 1.35), c((w / 6) * (n + 1), d + 0.8, 0.95), c((w / 6) * n, d + 0.8, 0.95)])}
          fill={n % 2 ? '#fff' : '#d9483b'}
        />
      ))}
      {[0, 1, 2].map((n) => (
        <g key={n} transform={`translate(${sx} ${sy - n * 12})`}>
          <path d="M-30 -10 V0 A30 12 0 0 0 30 0 V-10Z" fill="#161e2b" />
          <ellipse cy="-10" rx="30" ry="12" fill="#2b394e" />
          <ellipse cy="-10" rx="14" ry="5.5" fill="#0b1220" />
        </g>
      ))}
    </g>
  )
}

// A building going up: bare slabs, columns and rods for the next floor.
function BuildingSite({ block }) {
  const c = (dx, dy, z) => at(...block, -2.4 + dx, -2.4 + dy, z)
  const w = 3.3
  const columns = [[0.15, 0.15], [w - 0.15, 0.15], [0.15, w - 0.15], [w - 0.15, w - 0.15]]
  const slab = (z) => (
    <g key={z}>
      <polygon points={points([c(0, w, z), c(w, w, z), c(w, w, z + 0.22), c(0, w, z + 0.22)])} fill="#a9b3b8" />
      <polygon points={points([c(w, 0, z), c(w, w, z), c(w, w, z + 0.22), c(w, 0, z + 0.22)])} fill="#87939b" />
      <polygon points={points([c(0, 0, z + 0.22), c(w, 0, z + 0.22), c(w, w, z + 0.22), c(0, w, z + 0.22)])} fill="#cdd5d8" />
    </g>
  )
  const posts = (z, height, colour, width) => (
    <path key={`p${z}`} d={columns.map(([x, y]) => line(c(x, y, z), c(x, y, z + height))).join(' ')} stroke={colour} strokeWidth={width} />
  )
  return (
    <g>
      {slab(0)}
      {posts(0.22, 1.3, '#95a0a7', 11)}
      {slab(1.5)}
      {posts(1.72, 1.3, '#95a0a7', 11)}
      {slab(3)}
      {posts(3.22, 0.55, '#95a0a7', 11)}
      {posts(3.75, 0.75, '#9a5638', 4)}
    </g>
  )
}

// An open drain along the street, blocked with leaves.
function StreetDrain({ isDry }) {
  const c = (dx, dy) => at(2, 2, dx, HALF + dy)
  const bars = Array.from({ length: 7 }, (_, n) => -1.7 + n * 0.6)
  const [x, y] = SPOTS.drain.pos
  return (
    <g className={isDry ? 'is-dry' : undefined}>
      <polygon points={points([c(-2.65, 0.02), c(2.65, 0.02), c(2.65, 0.84), c(-2.65, 0.84)])} fill="#7c8b96" />
      <polygon points={points([c(-2.5, 0.16), c(2.5, 0.16), c(2.5, 0.7), c(-2.5, 0.7)])} fill="#1b2736" />
      <g className="roof-water">
        <polygon points={points([c(-2.5, 0.16), c(2.5, 0.16), c(2.5, 0.7), c(-2.5, 0.7)])} fill="#2cc4b4" />
        <Ripple cx={x} cy={y} rx={20} ry={7} />
      </g>
      <path d={bars.map((b) => line(c(b, 0.1), c(b, 0.76))).join(' ')} stroke="#b3c0c9" strokeWidth="4.5" />
      <g className="roof-water" transform={`translate(${x} ${y})`}>
        <path d="M18 4 c10 -14 28 -12 36 -2 c-10 12 -26 12 -36 2Z" fill="#8a6a2c" />
        <path d="M34 18 c4 -14 22 -18 32 -10 c-6 14 -20 18 -32 10Z" fill="#5f7f35" />
        <path d="M-44 -18 c8 -12 22 -12 30 -4 c-8 10 -22 12 -30 4Z" fill="#a8562f" />
      </g>
    </g>
  )
}

// A CNG auto-rickshaw driving along the street (it stands still when the
// visitor prefers less motion).
function Cng() {
  const [ox, oy] = at(0, 0)
  const c = (dx, dy, z) => {
    const [x, y] = at(0, 0, dx, dy, z)
    return [x - ox, y - oy]
  }
  const box = (x0, x1, z0, z1, side, front, roof) => (
    <>
      <polygon points={points([c(x0, 0.8, z0), c(x1, 0.8, z0), c(x1, 0.8, z1), c(x0, 0.8, z1)])} fill={side} />
      <polygon points={points([c(x1, 0, z0), c(x1, 0.8, z0), c(x1, 0.8, z1), c(x1, 0, z1)])} fill={front} />
      <polygon points={points([c(x0, 0, z1), c(x1, 0, z1), c(x1, 0.8, z1), c(x0, 0.8, z1)])} fill={roof} />
    </>
  )
  const wheel = ([x, y]) => <ellipse cx={x} cy={y} rx="5" ry="6.5" fill="#0b1220" />
  const [x, y] = at(0, 1, 1.9, 2.8)
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="map-cng">
        <polygon points={points([c(-0.05, -0.05, 0), c(1.75, -0.05, 0), c(1.75, 0.95, 0), c(-0.05, 0.95, 0)])} className="roof-shadow" />
        {box(0, 1.6, 0.16, 0.62, '#1f8a4c', '#17693a', '#1f8a4c')}
        {box(0.05, 1.4, 0.62, 1.12, '#22303f', '#bfe0ea', '#1f8a4c')}
        {box(0, 1.5, 1.12, 1.26, '#27a35b', '#1b7d45', '#35b56b')}
        <path d={line(c(0.62, 0.8, 0.62), c(0.62, 0.8, 1.12))} stroke="#27a35b" strokeWidth="4" />
        {wheel(c(0.3, 0.84, 0.16))}
        {wheel(c(1.3, 0.84, 0.16))}
      </g>
    </g>
  )
}

function Item({ spot, isDry, children }) {
  const { pos, scale } = SPOTS[spot]
  return (
    <g transform={`translate(${pos[0]} ${pos[1]}) scale(${scale})`} className={isDry(spot) ? 'is-dry' : undefined}>
      {children}
    </g>
  )
}

// Drawn from the back of the map to the front, so nearer things overlap.
function Neighbourhood({ isDry }) {
  const [tankX, tankY] = at(1, 1, 1.45, -1.35, 3)
  return (
    <g className="map-buildings">
      {/* left out on a phone, where it would sit behind the buttons */}
      <g className="max-md:hidden">
        <Building block={[0, 0]} x0={-2.2} y0={-2.2} w={2} d={4.2} h={2.4} colour="#b7cbd9" />
      </g>
      <Building block={[0, 0]} x0={0.3} y0={-2.2} w={2} d={2.6} h={1.7} colour="#f0d9a8" />
      <Tree block={[0, 0]} dx={1.6} dy={1.6} size={0.8} />

      <Building block={[1, 0]} x0={-2.2} y0={-2.2} w={2.2} d={2.4} h={2.6} colour="#e7b9a8" />
      <Building block={[1, 0]} x0={0.2} y0={-1.2} w={2.1} d={3.4} h={1.7} colour="#c3d9c9" />
      <Tree block={[0, 1]} dx={1.9} dy={-1.6} size={0.85} />
      <Tree block={[0, 1]} dx={2} dy={1.2} />
      <Tree block={[0, 1]} dx={0.6} dy={2} size={0.8} />

      <Tree block={[2, 0]} dx={-1.8} dy={0.4} />
      <Tree block={[2, 0]} dx={-1.4} dy={2} size={0.8} />
      <Tree block={[2, 0]} dx={-0.2} dy={1.4} size={0.95} />

      {/* a block of flats with a puddle on its roof */}
      <Building block={[1, 1]} x0={-2.1} y0={-2} w={4.2} d={4} h={3} colour="#f3dfb4" />
      <g transform={`translate(${tankX} ${tankY})`}>
        <path d="M-17 -2 V-30 A17 7 0 0 1 17 -30 V-2 A17 7 0 0 1 -17 -2Z" fill="#1c2634" />
        <path d="M-17 -12 A17 7 0 0 0 17 -12 M-17 -21 A17 7 0 0 0 17 -21" fill="none" stroke="#43546d" strokeWidth="2.5" />
      </g>
      <Item spot="rooftop" isDry={isDry}><Puddle /></Item>

      <Tree block={[0, 3]} dx={1.8} dy={1.4} size={0.9} />
      <Tree block={[0, 3]} dx={0.4} dy={2} size={0.7} />

      <BuildingSite block={[2, 1]} />
      <Item spot="construction" isDry={isDry}><MixingTray /></Item>

      <Cng />

      <TyreShop block={[1, 2]} />
      <Item spot="tyre" isDry={isDry}><Tyre /></Item>

      <Tree block={[0, 4]} dx={1.2} dy={-0.6} />
      <Tree block={[0, 4]} dx={1.9} dy={1.2} size={0.8} />
      <Tree block={[0, 4]} dx={-0.4} dy={0.8} size={0.9} />

      <TinHouse block={[1, 3]} x0={-2.2} y0={-1.8} w={3.5} d={2.4} />
      <Tree block={[1, 3]} dx={-1.6} dy={1.9} size={0.8} />
      <Item spot="container" isDry={isDry}><Drum /></Item>

      {/* a long low school or market building beside the street drain */}
      <Building block={[2, 2]} x0={-2.2} y0={-2.2} w={4.3} d={2.1} h={1.2} colour="#a9cdbb" floors={1} />
      <Tree block={[2, 2]} dx={-1.6} dy={1.2} size={0.75} />
      <Tree block={[2, 2]} dx={2} dy={1.2} size={0.75} />
      <StreetDrain isDry={isDry('drain')} />

      <Building block={[3, 1]} x0={-2.2} y0={-2.2} w={2.1} d={4.2} h={2.2} colour="#f0c7a0" />
      <Building block={[3, 1]} x0={0.2} y0={-0.6} w={2} d={2.6} h={1.5} colour="#b7cbd9" />
      <Building block={[1, 4]} x0={-2} y0={-2} w={2.8} d={2.4} h={1.1} colour="#e7b9a8" floors={1} />
      <Tree block={[1, 4]} dx={1.8} dy={-1.6} size={0.9} />
      <Tree block={[2, 3]} dx={-1.2} dy={0.2} size={0.85} />
      <Tree block={[2, 3]} dx={0.6} dy={-0.4} size={0.95} />
      <Tree block={[3, 2]} dx={-1.8} dy={-1.4} size={0.9} />
      <Tree block={[3, 2]} dx={0} dy={-2} />
    </g>
  )
}

// One short shower when the page opens; it stops, and the water stays behind.
function Rain({ width, height }) {
  const drops = Array.from({ length: 46 }, (_, i) => ({
    x: (i * 137.5) % width,
    y: (i * 71.3) % (height * 0.5),
    delay: (i * 0.067) % 0.8,
  }))
  return (
    <g className="roof-rain">
      {drops.map((drop, i) => (
        <path key={i} d={`M${drop.x} ${drop.y} l-5 22`} strokeWidth="2" strokeLinecap="round" style={{ animationDelay: `${drop.delay}s` }} />
      ))}
    </g>
  )
}
