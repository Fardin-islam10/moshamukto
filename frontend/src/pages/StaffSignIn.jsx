import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, LoaderCircle, LogIn } from 'lucide-react'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { Logo } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { wakeServer } from '../services/api.js'
import { signIn } from '../services/auth.js'

const ERRORS = {
  invalid: 'staff.signIn.error.invalid',
  too_many: 'staff.signIn.error.tooMany',
  unreachable: 'staff.signIn.error.unreachable',
  not_staff: 'staff.signIn.error.notStaff',
  not_signed_in: 'staff.signIn.error.ended',
}

// `notice` explains why someone was returned here, e.g. the session ended.
export default function StaffSignIn({ notice, onSignedIn }) {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(notice)

  useEffect(wakeServer, [])

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(email.trim(), password)
      onSignedIn()
    } catch (problem) {
      setPassword('')
      setError(problem.code ?? 'unreachable')
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link to="/" aria-label={t('nav.homeAria')}>
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 pb-20 pt-6">
        <div className="card w-full max-w-md p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">{t('staff.signIn.title')}</h1>
          <p className="muted mt-2 text-sm">{t('staff.signIn.intro')}</p>
          {error && (
            <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-coral-600/30 bg-coral-600/10 p-3 text-sm font-medium text-coral-600 dark:text-coral-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t(ERRORS[error] ?? ERRORS.unreachable)}
            </p>
          )}
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block">
              <span className="label">{t('staff.signIn.email')}</span>
              <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-1.5" />
            </label>
            <label className="block">
              <span className="label">{t('staff.signIn.password')}</span>
              <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field mt-1.5" />
            </label>
            <button type="submit" disabled={busy} className="btn-primary h-11 w-full">
              {busy ? <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <LogIn className="h-4 w-4" aria-hidden="true" />}
              {t(busy ? 'staff.signIn.busy' : 'staff.signIn.submit')}
            </button>
          </form>
          <p className="muted mt-5 text-xs">{t('staff.signIn.note')}</p>
          <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-4 text-sm dark:border-navy-700">
            <Link to="/" className="inline-flex items-center gap-1.5 text-slate-600 hover:underline dark:text-slate-400">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t('admin.backToSite')}
            </Link>
            <Link to="/admin" className="font-medium text-teal-700 hover:underline dark:text-teal-400">
              {t('staff.signIn.demo')}
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
