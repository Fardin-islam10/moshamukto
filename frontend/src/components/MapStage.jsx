import { Component, lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Box, Pause, Play, Square } from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { cleanedAt, clockOf, reportedAt, today } from '../utils/cleanUpClock.js'
import { MAP_COLOURS, roundForPublic } from '../utils/constants.js'

// The map with its legend and replay bar. Every site is drawn as it was at one
// moment in time, so "play" only has to move that moment.

// The 3D map is a large download, so only this page loads it.
const CityMap = lazy(() => import('./CityMap.jsx'))
const FlatMap = lazy(() => import('./FlatMap.jsx'))

const DAY = 24 * 60 * 60 * 1000
const PLAY_MS = 10_000
const FALL_MS = DAY / 2 // of the replayed time
const TALLEST_DAYS = 14
const GROUPS = ['waiting', 'overdue', 'clean']

// The public map knows only the day, so those start at midnight in Dhaka.
const moment = (value) => (value ? Date.parse(value.length === 10 ? `${value}T00:00:00+06:00` : value) : null)

function siteAt(report, at) {
  const from = moment(reportedAt(report)) ?? 0
  const until = report.status === 'resolved' ? (moment(cleanedAt(report)) ?? 0) : Infinity
  if (from > at) return null
  const days = Math.min((Math.min(at, until) - from) / DAY, TALLEST_DAYS)
  if (at >= until) return { group: 'clean', level: (days + 0.5) * Math.max(0, 1 - (at - until) / FALL_MS) }
  const clock = clockOf({ ...report, status: 'verified' }, today(at))
  return { group: clock?.state ?? 'waiting', level: from ? days + 0.5 : 0.5 }
}

// Falls back to the flat map when the 3D code itself cannot be downloaded or fails.
class Guard extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function MapStage({ reports, frame, selectedId, onSelect, card, notice }) {
  const { t, formatNumber, formatDate } = useTranslation()
  const { theme } = useTheme()
  const [flat, setFlat] = useState(false) // true: 3D is not available here
  const [tilted, setTilted] = useState(true)
  const [hidden, setHidden] = useState([])
  const [at, setAt] = useState(null) // null: now
  const [playing, setPlaying] = useState(false)

  const now = useMemo(() => Date.now(), [reports])
  const start = useMemo(() => {
    const first = Math.min(now, ...reports.map((r) => moment(reportedAt(r)) ?? now))
    return Math.floor(first / DAY) * DAY
  }, [reports, now])
  const moved = at === null ? now : Math.min(Math.max(at, start), now)

  const all = useMemo(
    () =>
      reports.flatMap((report) => {
        const state = siteAt(report, moved)
        if (!state) return []
        return [{ id: report.id, lat: roundForPublic(report.lat), lng: roundForPublic(report.lng), label: `${t(`siteType.${report.siteType}`)}, ${t(`map.group.${state.group}`)}`, ...state }]
      }),
    [reports, moved, t],
  )
  const sites = useMemo(() => all.filter((site) => !hidden.includes(site.group)), [all, hidden])
  const home = useMemo(() => reports.map((r) => [roundForPublic(r.lng), roundForPublic(r.lat)]), [reports])

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let request = requestAnimationFrame(function step(time) {
      const passed = ((time - last) / PLAY_MS) * (now - start)
      last = time
      setAt((value) => {
        const next = (value ?? start) + passed
        return next >= now ? null : next
      })
      request = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(request)
  }, [playing, start, now])

  // Reaching the present ends the replay.
  useEffect(() => {
    if (at === null) setPlaying(false)
  }, [at])

  const togglePlay = () => {
    if (!playing && at === null) setAt(start)
    setPlaying(!playing)
  }
  const toggle = (group) => setHidden((list) => (list.includes(group) ? list.filter((g) => g !== group) : [...list, group]))

  const MapView = flat ? FlatMap : CityMap
  const loading = <p className="muted flex h-full items-center justify-center text-sm">{t('common.loading')}</p>

  return (
    // On a phone the parts are stacked, with the chosen site right under the map.
    <div className="relative flex flex-col rounded-2xl sm:block" data-tour="map">
      <div className="map-frame relative isolate h-[58vh] min-h-96 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-[72vh] lg:h-[700px] dark:border-navy-700 dark:bg-navy-950">
        <Guard key={flat} onFail={() => setFlat(true)}>
          <Suspense fallback={loading}>
            <MapView sites={sites} home={home} frame={frame} selectedId={selectedId} tilted={tilted} onSelect={onSelect} onFail={() => setFlat(true)} />
          </Suspense>
        </Guard>
        {notice}
      </div>

      <section className="card order-2 mt-3 p-4 sm:absolute sm:left-4 sm:top-4 sm:z-[600] sm:mt-0 sm:w-72" aria-labelledby="map-legend">
        <h2 id="map-legend" className="font-bold leading-snug">{t('map.question')}</h2>
        <p className="muted mt-1 text-sm">{t(flat ? 'map.howToReadFlat' : 'map.howToRead')}</p>
        <div className="mt-3 flex flex-wrap gap-1 sm:flex-col">
          {GROUPS.map((group) => {
            const on = !hidden.includes(group)
            return (
              <button
                key={group}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(group)}
                className={`flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-left text-sm transition-colors hover:bg-slate-100 dark:hover:bg-navy-800 ${on ? '' : 'opacity-45'}`}
              >
                <span
                  className={group === 'clean' ? 'h-2 w-4 shrink-0 rounded-[50%]' : `mx-1 w-2 shrink-0 rounded-sm ${group === 'overdue' ? 'h-6' : 'h-4'}`}
                  style={{ backgroundColor: MAP_COLOURS[theme][group] }}
                  aria-hidden="true"
                />
                <span className="font-bold tabular-nums">{formatNumber(all.filter((site) => site.group === group).length)}</span>
                <span className={on ? '' : 'line-through'}>{t(`map.group.${group}`)}</span>
              </button>
            )
          })}
        </div>
      </section>

      {!flat && (
        <button type="button" onClick={() => setTilted(!tilted)} className="btn-secondary absolute right-4 top-4 z-[600] px-3">
          {tilted ? <Square className="h-4 w-4" aria-hidden="true" /> : <Box className="h-4 w-4" aria-hidden="true" />}
          {t(tilted ? 'map.flat' : 'map.tilted')}
        </button>
      )}

      {now - start > 2 * DAY && (
        <div className="card order-3 mt-3 flex items-center gap-4 p-3 sm:absolute sm:inset-x-4 sm:bottom-9 sm:z-[600] sm:mx-auto sm:mt-0 sm:max-w-xl">
          <button type="button" onClick={togglePlay} className="btn-primary min-h-11 shrink-0">
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            {t(playing ? 'map.pause' : 'map.play')}
          </button>
          <label className="min-w-0 flex-1 text-sm font-semibold">
            {formatDate(moved, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' })}
            <input
              type="range"
              min={start}
              max={now}
              step={DAY / 24}
              value={moved}
              aria-valuetext={formatDate(moved, { day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' })}
              onChange={(event) => {
                const value = Number(event.target.value)
                setPlaying(false)
                setAt(now - value < DAY / 24 ? null : value)
              }}
              className="mt-1 block w-full accent-teal-600"
            />
          </label>
        </div>
      )}

      {card && <div className="order-1 mt-3 sm:absolute sm:right-4 sm:top-20 sm:z-[600] sm:mt-0 sm:w-72">{card}</div>}
    </div>
  )
}
