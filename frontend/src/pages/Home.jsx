import { Link } from 'react-router-dom'
import { ArrowRight, Camera, Check, Map } from 'lucide-react'
import HeroVisual from '../components/HeroVisual.jsx'
import { CheckDrawing, CleanUpDrawing, ReportDrawing } from '../components/StoryVisual.jsx'
import { TourButton } from '../components/GuidedTour.jsx'
import { useTranslation } from '../hooks/useTranslation.js'

const STORY = [
  { key: 'report', Drawing: ReportDrawing },
  { key: 'check', Drawing: CheckDrawing, planned: true },
  { key: 'cleanUp', Drawing: CleanUpDrawing },
]

// Only things that work today. Planned work is marked where it is mentioned.
const POINTS = ['a', 'b', 'c', 'd']

function PointList({ name, tickClass }) {
  const { t } = useTranslation()
  return (
    <ul className="mt-6 space-y-4 text-lg">
      {POINTS.map((point) => (
        <li key={point} className="flex gap-3">
          <Check className={`mt-1 h-5 w-5 shrink-0 ${tickClass}`} aria-hidden="true" />
          {t(`home.${name}.points.${point}`)}
        </li>
      ))}
    </ul>
  )
}

export default function Home() {
  const { t, formatNumber } = useTranslation()

  return (
    <div>
      {/* Hero: the headline sits on the quiet side of the map. */}
      <section className="map-ground relative overflow-hidden lg:min-h-[max(656px,calc(40vw+90px))]">
        <div className="pointer-events-none relative z-10 mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-14">
          <div className="pointer-events-auto max-w-xl lg:max-w-[34rem]" data-tour="hero">
            <h1 className="whitespace-pre-line text-[2.25rem] font-extrabold leading-[1.08] tracking-tight min-[400px]:text-[2.5rem] sm:text-[3.4rem]">{t('home.headline')}</h1>
            <p className="mt-4 max-w-lg text-lg text-slate-700 lg:max-w-md xl:max-w-lg dark:text-slate-200">{t('home.subhead')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/report" className="btn-dark h-12 px-5 text-base">
                <Camera className="h-5 w-5" aria-hidden="true" />
                {t('home.ctaReport')}
              </Link>
              <TourButton className="btn h-12 bg-white/80 px-4 text-base hover:bg-white dark:bg-navy-950/80 dark:hover:bg-navy-950" />
            </div>
          </div>
        </div>
        <HeroVisual />
      </section>

      {/* What happens to a report, told as one picture in three parts */}
      <section id="how-it-works" className="scroll-mt-16 bg-white py-16 sm:py-24 dark:bg-navy-950" aria-labelledby="story-title">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="story-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('home.story.title')}</h2>
          <p className="muted mt-3 max-w-2xl text-lg">{t('home.story.intro')}</p>
          <ol className="mt-10 grid gap-y-10 md:grid-cols-3">
            {STORY.map(({ key, Drawing, planned }, index) => (
              <li key={key} className="group">
                <div className="roof-sky overflow-hidden rounded-2xl md:-mr-px md:rounded-none md:group-last:mr-0 md:group-first:rounded-l-3xl md:group-last:rounded-r-3xl">
                  <Drawing />
                </div>
                <div className="mt-6 md:pr-8">
                  <h3 className="text-xl font-bold">
                    {formatNumber(index + 1)}. {t(`home.story.${key}.title`)}
                  </h3>
                  <p className="muted mt-2">{t(`home.story.${key}.text`)}</p>
                  {planned && <p className="mt-3 border-l-2 border-blue-500 pl-3 text-sm text-slate-600 dark:text-slate-400">{t('home.story.planned')}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* The two groups of people who use it */}
      <section className="grid lg:grid-cols-2">
        <div className="bg-canvas px-4 py-16 sm:px-6 sm:py-20 dark:bg-navy-900">
          <div className="mx-auto max-w-xl lg:mr-12 lg:ml-auto lg:max-w-[34rem]">
            <h2 className="text-3xl font-extrabold tracking-tight">{t('home.residents.title')}</h2>
            <PointList name="residents" tickClass="text-teal-700 dark:text-teal-400" />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/map" className="btn-secondary h-12 px-5 text-base">
                <Map className="h-5 w-5" aria-hidden="true" />
                {t('home.residents.map')}
              </Link>
              <Link to="/track" className="btn-ghost h-12 px-4 text-base">
                {t('nav.track')}
              </Link>
            </div>
          </div>
        </div>
        <div className="bg-navy-950 px-4 py-16 text-white sm:px-6 sm:py-20">
          <div className="mx-auto max-w-xl lg:ml-12 lg:mr-auto lg:max-w-[34rem]">
            <h2 className="text-3xl font-extrabold tracking-tight">{t('home.teams.title')}</h2>
            <PointList name="teams" tickClass="text-teal-400" />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/for-cities" className="btn-primary h-12 px-5 text-base">
                {t('nav.forCities')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/admin" className="btn h-12 px-4 text-base hover:bg-white/10">
                {t('home.cta.admin')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SDG 3 alignment */}
      <section className="bg-white py-16 sm:py-24 dark:bg-navy-950" aria-labelledby="sdg-title">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <h2 id="sdg-title" className="text-3xl font-extrabold leading-tight tracking-tight">{t('home.sdg.title')}</h2>
            <p className="muted mt-4">{t('home.sdg.intro')}</p>
          </div>
          <div>
            <dl className="space-y-7">
              {['t33', 't3d'].map((key) => (
                <div key={key}>
                  <dt className="text-lg font-bold">{t(`home.sdg.items.${key}.title`)}</dt>
                  <dd className="muted mt-1.5">{t(`home.sdg.items.${key}.text`)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-7 text-sm text-slate-500 dark:text-slate-400">{t('home.sdg.note')}</p>
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="bg-teal-500 text-navy-950">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">{t('home.cta.title')}</h2>
            <p className="mt-2 max-w-xl text-lg">{t('home.cta.text')}</p>
          </div>
          <Link to="/report" className="btn h-12 shrink-0 bg-navy-950 px-5 text-base text-white hover:bg-navy-800">
            <Camera className="h-5 w-5" aria-hidden="true" />
            {t('home.ctaReport')}
          </Link>
        </div>
      </section>
    </div>
  )
}
