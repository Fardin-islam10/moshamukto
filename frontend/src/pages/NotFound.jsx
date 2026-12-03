import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-navy-800 dark:text-slate-400">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">{t('notFound.title')}</h1>
      <p className="muted mt-2">{t('notFound.text')}</p>
      <Link to="/" className="btn-primary mt-6">
        {t('notFound.home')}
      </Link>
    </div>
  )
}
