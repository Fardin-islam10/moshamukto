import { Drum } from './HeroVisual.jsx'

// "What happens to your photo": the drum from the rooftop scene, followed
// through the three stages. Decorative; the text beside it says the same.
// The floor sits at the same height in each drawing, so that side by side
// they read as one picture.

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

function Tick({ x, y, r }) {
  return (
    <g transform={`translate(${x} ${y})`}>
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
