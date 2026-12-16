import { useState } from 'react'
import { AlertCircle, Check, CheckCircle2, RotateCcw, X } from 'lucide-react'
import PrivatePhoto from './PrivatePhoto.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { answerCleanUp, getCleanUpPhoto } from '../services/api.js'

const ERRORS = {
  answer_not_allowed: 'track.cleanUp.alreadyAnswered',
  too_many_requests: 'track.error.tooMany',
  unreachable: 'track.error.unreachable',
}

// What the resident sees after a clean-up: the officer's photo, and one question.
// `onAnswered` receives the report as it is after the answer.
export default function CleanUpResult({ report, code, onAnswered }) {
  const { t, formatDate } = useTranslation()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const { completedAt, hasPhoto, answer } = report.cleanUp

  const send = async (value) => {
    if (value === 'not_clean' && !window.confirm(t('track.cleanUp.confirmNo'))) return
    setSending(true)
    setError(null)
    try {
      onAnswered(await answerCleanUp(code, value))
    } catch (problem) {
      setError(ERRORS[problem.code] ?? 'track.error.unexpected')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="card mt-4 p-5" aria-labelledby="clean-up-title">
      <h2 id="clean-up-title" className="font-semibold">
        {t('track.cleanUp.title')}
      </h2>
      <p className="muted mt-1 text-sm">{t(hasPhoto ? 'track.cleanUp.photoTaken' : 'track.cleanUp.noPhoto', { date: formatDate(completedAt) })}</p>
      {hasPhoto && (
        <div className="mt-3">
          <PrivatePhoto photoId={code + completedAt} load={() => getCleanUpPhoto(code)} alt={t('track.cleanUp.photoAlt')} />
        </div>
      )}
      {answer ? (
        <p className={`mt-4 flex items-start gap-2 rounded-xl p-3 text-sm font-medium ${answer === 'clean' ? 'bg-green-600/10 text-green-800 dark:text-green-300' : 'bg-amber-500/10 text-amber-900 dark:text-amber-200'}`}>
          {answer === 'clean' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
          {t(`track.cleanUp.answered.${answer}`)}
        </p>
      ) : report.status === 'resolved' ? (
        <div className="mt-4">
          <p className="font-semibold">{t('track.cleanUp.question')}</p>
          <p className="muted mt-0.5 text-sm">{t('track.cleanUp.questionHelp')}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={sending} onClick={() => send('clean')} className="btn-primary h-12 text-base">
              <Check className="h-5 w-5" aria-hidden="true" />
              {t('track.cleanUp.yes')}
            </button>
            <button type="button" disabled={sending} onClick={() => send('not_clean')} className="btn-secondary h-12 text-base">
              <X className="h-5 w-5" aria-hidden="true" />
              {t('track.cleanUp.no')}
            </button>
          </div>
        </div>
      ) : null}
      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 text-sm font-medium text-coral-600 dark:text-coral-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t(error)}
        </p>
      )}
    </section>
  )
}
