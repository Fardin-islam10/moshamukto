import { Component } from 'react'
import { useTranslation } from '../hooks/useTranslation.js'

// Shows a translated message instead of a blank page if a screen crashes,
// for example if a chunk fails to download on a poor connection.

function Fallback() {
  const { t } = useTranslation()
  return (
    <div role="alert" className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">{t('errorPage.title')}</h1>
      <p className="mt-2 text-slate-600">{t('errorPage.text')}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800"
      >
        {t('errorPage.reload')}
      </button>
    </div>
  )
}

export default class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('DengueWatch BD screen error:', error, info.componentStack)
  }

  render() {
    return this.state.hasError ? <Fallback /> : this.props.children
  }
}
