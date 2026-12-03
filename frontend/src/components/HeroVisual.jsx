import { CheckCircle2, MapPin } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { STATUS_COLOURS } from '../utils/constants.js'

// Decorative illustration of the map view for the landing page. It is drawn
// in SVG (no map tiles, no Leaflet) so the home page stays light, and it is
// labelled as an illustration — the points are not real or sample reports.

const POINTS = [
  [118, 96, 'submitted'], [176, 140, 'under_review'], [228, 92, 'verified'], [292, 168, 'resolved'],
  [140, 214, 'verified'], [338, 104, 'submitted'], [384, 210, 'action_assigned'], [250, 252, 'under_review'],
  [96, 300, 'resolved'], [196, 318, 'submitted'], [318, 300, 'verified'], [420, 316, 'resolved'],
  [446, 132, 'under_review'], [364, 362, 'submitted'],
]

export default function HeroVisual() {
  const { t } = useTranslation()
  return (
    <figure className="relative" aria-label={t('home.visual.alt')}>
      <div className="relative overflow-hidden rounded-3xl border border-navy-700 bg-navy-900 shadow-2xl shadow-navy-950/20">
        {/* window bar */}
        <div className="flex items-center gap-2 border-b border-navy-700 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-coral-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-teal-400/80" />
          <span className="ml-3 truncate text-xs font-medium text-slate-400">{t('home.visual.title')}</span>
          <span className="ml-auto shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-slate-300">{t('home.visual.label')}</span>
        </div>

        <svg viewBox="0 0 520 420" className="block h-auto w-full" role="presentation" aria-hidden="true">
          <defs>
            <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse">
              <path d="M26 0H0V26" fill="none" stroke="#2b3a54" strokeWidth="0.6" />
            </pattern>
            <radialGradient id="glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="520" height="420" fill="url(#grid)" />
          {/* stylised rivers (not real geography) */}
          <path d="M-10 380 C 80 330, 120 360, 190 300 S 300 250, 330 180 S 420 90, 540 70" fill="none" stroke="#14b8a6" strokeOpacity="0.22" strokeWidth="14" strokeLinecap="round" />
          <path d="M60 -10 C 70 60, 40 120, 90 170 S 120 260, 70 430" fill="none" stroke="#14b8a6" strokeOpacity="0.12" strokeWidth="8" strokeLinecap="round" />
          {/* area outlines */}
          <g fill="none" stroke="#475569" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="4 4">
            <path d="M70 60 L210 48 L262 150 L150 186 L60 150 Z" />
            <path d="M262 150 L400 70 L486 170 L410 250 L300 222 Z" />
            <path d="M60 238 L150 186 L300 222 L280 360 L120 378 Z" />
            <path d="M300 222 L410 250 L480 360 L330 396 L280 360 Z" />
          </g>
          {/* highlighted area */}
          <circle cx="228" cy="92" r="70" fill="url(#glow)" />
          <circle cx="228" cy="92" r="20" fill="none" stroke="#14b8a6" strokeOpacity="0.5" />
          <circle cx="228" cy="92" r="34" fill="none" stroke="#14b8a6" strokeOpacity="0.25" />
          {POINTS.map(([x, y, status]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="9" fill={STATUS_COLOURS[status]} fillOpacity="0.25" />
              <circle cx={x} cy={y} r="5" fill={STATUS_COLOURS[status]} stroke="#0b1220" strokeWidth="1.5" />
            </g>
          ))}
        </svg>

        {/* legend */}
        <div className="absolute bottom-4 left-4 flex flex-wrap gap-x-3 gap-y-1 rounded-xl border border-navy-700 bg-navy-950/85 px-3 py-2 text-[11px] text-slate-300 backdrop-blur">
          {['submitted', 'verified', 'resolved'].map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLOURS[s] }} />
              {t(`status.${s}`)}
            </span>
          ))}
        </div>
      </div>

      {/* floating detail card */}
      <div className="absolute -right-3 top-24 hidden w-56 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:block dark:border-navy-700 dark:bg-navy-900">
        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <MapPin className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
          {t('home.visual.cardEyebrow')}
        </p>
        <p className="mt-1 text-sm font-semibold">{t('siteType.tyre')}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t('home.visual.cardStatus')}
        </p>
      </div>
    </figure>
  )
}
