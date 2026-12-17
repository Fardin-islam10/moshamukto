import { useState } from 'react'
import { AlertCircle, CheckCircle2, Hourglass, RotateCcw, ShieldAlert } from 'lucide-react'
import AfterPhotoForm from './AfterPhotoForm.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { sendResidentCleanUp } from '../services/api.js'
import { RESIDENT_CLEAN_UP_STATUSES } from '../utils/constants.js'

// "Fix it yourself": many places need no officer, only someone to pour the water
// out. The resident sees safe steps and can send a photo; a reviewer decides.
// The steps follow the US CDC: empty and scrub, turn over, cover or throw away.
// https://www.cdc.gov/mosquitoes/mosquito-control/mosquito-control-at-home.html

// Open drains and building sites are dangerous, so residents are never sent there.
const SAFE_TYPES = ['container', 'tyre', 'rooftop', 'other']

const ERRORS = {
  clean_up_not_allowed: 'selfClean.error.notAllowed',
  photo_invalid: 'report.sendError.photoInvalid',
  photo_too_large: 'report.sendError.photoInvalid',
  too_many_requests: 'track.error.tooMany',
  unreachable: 'track.error.unreachable',
}

const NOTES = {
  waiting: { Icon: Hourglass, style: 'bg-sky-500/10 text-sky-900 dark:text-sky-200' },
  confirmed: { Icon: CheckCircle2, style: 'bg-green-600/10 text-green-800 dark:text-green-300' },
  not_enough: { Icon: RotateCcw, style: 'bg-amber-500/10 text-amber-900 dark:text-amber-200' },
}

// `onSent` receives the report as it is after the photo was sent.
export default function SelfCleanUp({ report, code, onSent }) {
  const { t, formatDate } = useTranslation()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const sent = report.residentCleanUp
  const state = sent && (sent.decision ?? 'waiting')
  const open = RESIDENT_CLEAN_UP_STATUSES.includes(report.status)
  if (!open && !sent) return null
  const safe = SAFE_TYPES.includes(report.siteType)
  const note = state && NOTES[state]

  const send = async (photo) => {
    setSending(true)
    setError(null)
    try {
      onSent(await sendResidentCleanUp(code, photo))
    } catch (problem) {
      setError(ERRORS[problem.code] ?? 'track.error.unexpected')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="card mt-4 p-5" aria-labelledby="self-clean-title">
      <h2 id="self-clean-title" className="text-lg font-bold">
        {t(safe || sent ? 'selfClean.title' : 'selfClean.leaveTitle')}
      </h2>
      {note && (
        <p className={`mt-3 flex items-start gap-2 rounded-xl p-3 text-sm font-medium ${note.style}`}>
          <note.Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t(`selfClean.state.${state}`, { date: formatDate(sent.sentAt) })}
        </p>
      )}
      {open && state !== 'waiting' && !safe && <p className="muted mt-1 text-sm">{t(`selfClean.leave.${report.siteType}`)}</p>}
      {open && state !== 'waiting' && safe && (
        <>
          <p className="muted mt-1 text-sm">{t('selfClean.intro')}</p>
          <ol className="mt-3 space-y-2">
            {['one', 'two', 'three'].map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-500 text-sm font-bold text-navy-950" aria-hidden="true">
                  {t('selfClean.number').split(' ')[i]}
                </span>
                <span className="pt-0.5">{t(`selfClean.steps.${report.siteType}.${step}`)}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t('selfClean.safety')}
          </p>
          <div className="text-sm">
            <AfterPhotoForm title={t('selfClean.photoTitle')} help={t('selfClean.photoHelp')} sendLabel={t('selfClean.send')} busy={sending} onSend={send} />
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 text-sm font-medium text-coral-600 dark:text-coral-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t(error)}
        </p>
      )}
    </section>
  )
}
