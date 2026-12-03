import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, Info, X } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

// Short notifications. Callers pass a translation key, never raw text,
// so a toast still on screen after a language switch re-renders in the new language.

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), [])

  const notify = useCallback(
    (key, params, type = 'success') => {
      const id = Math.random().toString(36).slice(2)
      setToasts((list) => [...list, { id, key, params, type }])
      setTimeout(() => dismiss(id), 4500)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <ToastList toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

function ToastList({ toasts, onDismiss }) {
  const { t } = useTranslation()
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[1200] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon = toast.type === 'success' ? CheckCircle2 : Info
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl bg-navy-950 px-4 py-3 text-sm text-white shadow-xl ring-1 ring-white/10"
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-400" aria-hidden="true" />
            <p className="min-w-0 flex-1">{t(toast.key, toast.params)}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="shrink-0 rounded p-0.5 text-slate-300 hover:text-white"
              aria-label={t('common.close')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
