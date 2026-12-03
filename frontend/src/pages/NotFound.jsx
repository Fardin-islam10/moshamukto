import { Link } from 'react-router-dom'
import { useTranslation } from '../hooks/useTranslation.js'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">{t('notFound.title')}</h1>
      <p className="mt-2 text-slate-600">{t('notFound.text')}</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800">
        {t('notFound.home')}
      </Link>
    </div>
  )
}
