import { useEffect, useRef, useState } from 'react'
import { useTranslation } from '../hooks/useTranslation.js'
import { CheckDrawing, CleanUpDrawing, ReportDrawing, StoryStage } from './StoryVisual.jsx'

// "What happens to your photo". The scene stays on screen while the three
// steps scroll past, and follows the scroll position in both directions. The
// page scrolls normally; nothing is taken over. Visitors who prefer less
// motion get three still drawings instead.

const STEPS = [
  { key: 'report', Drawing: ReportDrawing },
  { key: 'check', Drawing: CheckDrawing, planned: true },
  { key: 'cleanUp', Drawing: CleanUpDrawing },
]

function usePrefersLessMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [less, setLess] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setLess(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return less
}

// How far the reader is through the steps: 0 at the start of the first step,
// 1 at the start of the second, up to 3 at the end of the last.
function useStoryProgress(listRef, enabled) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    if (!enabled) return undefined
    let frame = 0
    const measure = () => {
      frame = 0
      const readingLine = window.innerHeight * 0.68
      let next = 0
      for (const step of listRef.current?.children ?? []) {
        const { top, height } = step.getBoundingClientRect()
        next += Math.min(1, Math.max(0, (readingLine - top) / height))
      }
      setProgress(Math.round(next * 200) / 200)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [listRef, enabled])
  return progress
}

function StepText({ step, number }) {
  const { t, formatNumber } = useTranslation()
  return (
    <>
      <h3 className="text-2xl font-extrabold tracking-tight">
        {formatNumber(number)}. {t(`home.story.${step.key}.title`)}
      </h3>
      <p className="muted mt-2 text-lg">{t(`home.story.${step.key}.text`)}</p>
      {step.planned && <p className="mt-4 border-l-2 border-blue-500 pl-3 text-slate-600 dark:text-slate-400">{t('home.story.planned')}</p>}
    </>
  )
}

export default function ScrollStory() {
  const still = usePrefersLessMotion()
  const listRef = useRef(null)
  const progress = useStoryProgress(listRef, !still)

  if (still) {
    return (
      <ol className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.key}>
            <div className="roof-sky mb-6 overflow-hidden rounded-2xl">
              <step.Drawing />
            </div>
            <StepText step={step} number={index + 1} />
          </li>
        ))}
      </ol>
    )
  }

  return (
    <div className="mt-8 lg:mt-12 lg:grid lg:grid-cols-[1.5fr_1fr] lg:gap-14">
      {/* On a phone the scene stays under the header and the text passes below it. */}
      <div className="sticky top-16 z-10 -mx-4 bg-white px-4 pb-4 pt-3 sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:self-start lg:p-0 dark:bg-navy-950">
        <div className="roof-sky mx-auto aspect-[480/340] max-h-[46svh] w-full overflow-hidden rounded-2xl lg:max-h-[calc(100svh-8rem)] lg:rounded-3xl">
          <StoryStage progress={progress} />
        </div>
      </div>
      <ol ref={listRef} className="lg:pt-[22svh]">
        {STEPS.map((step, index) => (
          <li key={step.key} className="min-h-[58svh] pt-5 last:min-h-[44svh] lg:min-h-[72svh] lg:pt-0 lg:last:min-h-[60svh]">
            <StepText step={step} number={index + 1} />
          </li>
        ))}
      </ol>
    </div>
  )
}
