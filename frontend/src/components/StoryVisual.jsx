import { Drum } from './HeroVisual.jsx'

// "What happens to your photo": the drum from the map at the top, followed
// through the three stages. Decorative; the text beside it says the same.
// First three still drawings, then one scene that moves with the page.

const FLOOR = 158

function Frame({ children }) {
  return (
    <svg viewBox="0 0 360 230" className="block h-auto w-full" aria-hidden="true">
      <rect y={FLOOR - 34} width="360" height="34" className="roof-wall" />
      <rect y={FLOOR - 34} width="360" height="6" className="roof-wall-top" />
      <rect y={FLOOR} width="360" height={230 - FLOOR} className="roof-floor" />
      {children}
    </svg>
  )
}

// A picture of the drum, as it appears on a phone or a laptop.
function Photo({ x, y, width, height, scale }) {
  return (
    <svg x={x} y={y} width={width} height={height}>
      <rect width="100%" height="64%" fill="#cfe5e6" />
      <rect y="64%" width="100%" height="36%" fill="#bdc9cc" />
      <g transform={`translate(${width / 2} ${height * 0.88}) scale(${scale})`}>
        <Drum />
      </g>
    </svg>
  )
}

function Tick({ x, y, r, opacity = 1 }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={r} fill="#15803d" />
      <path d={`M${-r * 0.45} ${r * 0.02} l${r * 0.32} ${r * 0.34} l${r * 0.6} ${-r * 0.7}`} fill="none" stroke="#fff" strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

export function ReportDrawing() {
  return (
    <Frame>
      <g transform="translate(258 206)">
        <Drum />
      </g>
      <g transform="rotate(-7 110 120)">
        {/* forearm, then the phone, then the thumb in front of it */}
        <path d="M58 250 L72 168 C74 150 88 146 100 150 L142 160 L128 250Z" fill="#8d5a3b" />
        <path d="M50 212 H140 V250 H50Z" fill="#f2b632" />
        <rect x="66" y="30" width="88" height="158" rx="13" fill="#0b1220" />
        <Photo x={72} y={42} width={76} height={110} scale={0.42} />
        <circle cx="110" cy="170" r="10" fill="none" stroke="#fff" strokeWidth="3" />
        <circle cx="110" cy="170" r="5.5" fill="#fff" />
        <path d="M62 190 C54 166 66 148 80 152 C90 156 86 170 84 186Z" fill="#a56c49" />
      </g>
    </Frame>
  )
}

export function CheckDrawing() {
  return (
    <Frame>
      <rect x="62" y="34" width="236" height="148" rx="10" fill="#0b1220" />
      <rect x="71" y="43" width="218" height="130" fill="#fff" />
      <Photo x={71} y={43} width={112} height={130} scale={0.6} />
      <path d="M198 62 h74 M198 78 h52 M198 94 h64" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
      <Tick x={219} y={139} r={20} />
      <circle cx="263" cy="139" r="13" fill="none" stroke="#94a3b8" strokeWidth="3" />
      <path d="M258 134 l10 10 M268 134 l-10 10" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 182 H324 L338 198 H22Z" fill="#5d6d7b" />
      <path d="M22 198 H338 V203 H22Z" fill="#42505d" />
    </Frame>
  )
}

export function CleanUpDrawing() {
  return (
    <Frame>
      <g transform="translate(138 206)" className="is-dry">
        <Drum />
        {/* the lid */}
        <path d="M-58 -150 V-140 A58 16 0 0 0 58 -140 V-150Z" fill="#b5372c" />
        <ellipse cy="-150" rx="58" ry="16" fill="#d9483b" />
        <path d="M-14 -152 C-14 -168 14 -168 14 -152" fill="none" stroke="#8c271e" strokeWidth="6" strokeLinecap="round" />
      </g>
      <rect x="236" y="66" width="72" height="130" rx="11" fill="#0b1220" />
      <rect x="242" y="76" width="60" height="110" fill="#fff" />
      <Tick x={272} y={112} r={19} />
      <path d="M254 148 h36 M260 162 h24" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" />
    </Frame>
  )
}

/* ── The same story as one scene, for ScrollStory ────────────────────────── */

// Eased position of `p` between two points of the story, from 0 to 1.
function part(p, from, to) {
  const x = Math.min(1, Math.max(0, (p - from) / (to - from)))
  return x * x * (3 - 2 * x)
}
const mix = (a, b, amount) => a + (b - a) * amount

// progress runs from 0 to 3, one unit for each step. Every position below is
// worked out from it, so scrolling back plays the story backwards.
export function StoryStage({ progress: p }) {
  // 1. The phone comes in, takes the photo, and the photo lifts off the screen.
  const phoneIn = part(p, -0.35, 0.3)
  const flash = part(p, 0.38, 0.46) - part(p, 0.46, 0.62)
  const lift = part(p, 0.58, 0.9)
  const phoneOut = part(p, 1, 1.35)
  // 2. The photo lands on the reviewer's laptop and is verified.
  const laptop = part(p, 0.95, 1.4) - part(p, 2, 2.3)
  const land = part(p, 1.02, 1.42)
  const verified = part(p, 1.55, 1.75)
  // 3. The water goes, the lid drops, and the phone shows that it is done.
  const drain = part(p, 2.15, 2.35)
  const lid = part(p, 2.28, 2.52)
  const done = part(p, 2.42, 2.64)

  const laptopY = mix(330, 0, laptop)
  const photoX = mix(mix(107, 178, lift), 170, land)
  const photoY = mix(mix(142, 92, lift), 147 + laptopY, land)
  const photoSize = mix(mix(0.78, 1, lift), 1.18, land)

  return (
    <svg viewBox="0 0 480 340" preserveAspectRatio="xMidYMax slice" className="block h-full w-full" aria-hidden="true">
      <rect x="-200" y="186" width="880" height="50" className="roof-wall" />
      <rect x="-200" y="186" width="880" height="8" className="roof-wall-top" />
      <rect x="-200" y="236" width="880" height="110" className="roof-floor" />

      {/* the drum; it makes way for the laptop, then comes back */}
      <g transform="translate(268 308) scale(1.12)" opacity={1 - laptop}>
        <g style={{ '--dry': drain }} className="story-drum">
          <Drum />
        </g>
        <g transform={`translate(0 ${mix(-230, 0, lid)}) rotate(${mix(-16, 0, lid)} 0 -145)`} opacity={part(p, 2.2, 2.3)}>
          <path d="M-58 -150 V-140 A58 16 0 0 0 58 -140 V-150Z" fill="#b5372c" />
          <ellipse cy="-150" rx="58" ry="16" fill="#d9483b" />
          <path d="M-14 -152 C-14 -168 14 -168 14 -152" fill="none" stroke="#8c271e" strokeWidth="6" strokeLinecap="round" />
        </g>
      </g>

      {/* the resident's phone */}
      <g transform={`translate(${mix(-190, 0, phoneIn) - phoneOut * 230} ${mix(40, 0, phoneIn)}) rotate(-7 110 160)`}>
        <path d="M54 360 L66 232 C68 214 84 208 98 212 L146 224 L132 360Z" fill="#8d5a3b" />
        <path d="M42 300 H146 V370 H42Z" fill="#f2b632" />
        <rect x="58" y="64" width="102" height="188" rx="15" fill="#0b1220" />
        <Photo x={65} y={78} width={88} height={132} scale={0.48} />
        <rect x="65" y="78" width="88" height="132" fill="#fff" opacity={flash} />
        <circle cx="109" cy="231" r={mix(11, 8, flash)} fill="none" stroke="#fff" strokeWidth="3" />
        <circle cx="109" cy="231" r={mix(6, 4, flash)} fill="#fff" />
        <path d="M54 254 C45 226 60 206 76 211 C88 216 83 232 80 250Z" fill="#a56c49" />
      </g>

      {/* the reviewer's laptop */}
      <g transform={`translate(0 ${laptopY})`}>
        <rect x="92" y="52" width="296" height="190" rx="12" fill="#0b1220" />
        <rect x="102" y="62" width="276" height="170" fill="#fff" />
        <path d="M262 92 h92 M262 112 h64 M262 132 h80" stroke="#cbd5e1" strokeWidth="9" strokeLinecap="round" />
        <circle cx="288" cy="188" r="25" fill="none" stroke="#94a3b8" strokeWidth="3" opacity={1 - verified} />
        <path d="M277 189 l8 8 l15 -17" fill="none" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity={1 - verified} />
        <circle cx="344" cy="188" r="17" fill="none" stroke="#94a3b8" strokeWidth="3" />
        <path d="M338 182 l12 12 M350 182 l-12 12" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        {verified > 0 && <Tick x={288} y={188} r={mix(38, 26, verified)} opacity={verified} />}
        <path d="M58 242 H422 L440 262 H40Z" fill="#5d6d7b" />
        <path d="M40 262 H440 V269 H40Z" fill="#42505d" />
      </g>

      {/* the photo, on its way from the phone to the laptop */}
      <g
        transform={`translate(${photoX} ${photoY}) rotate(${mix(-7, mix(6, 0, land), lift)}) scale(${photoSize})`}
        opacity={part(p, 0.56, 0.62) * (1 - part(p, 2.02, 2.2))}
      >
        <rect x="-50" y="-62" width="100" height="124" rx="4" className="roof-shadow" transform="translate(4 5)" opacity={1 - land} />
        <rect x="-50" y="-62" width="100" height="124" rx="4" fill="#fff" />
        <Photo x={-44} y={-56} width={88} height={112} scale={0.47} />
      </g>

      {/* the resident's phone again, with the result */}
      <g transform={`translate(${mix(220, 0, done)} 0)`}>
        <rect x="364" y="112" width="92" height="172" rx="14" fill="#0b1220" />
        <rect x="371" y="124" width="78" height="148" fill="#fff" />
        <Tick x={410} y={174} r={mix(8, 25, part(p, 2.55, 2.7))} />
        <path d="M386 220 h48 M394 238 h32" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" />
      </g>
    </svg>
  )
}
