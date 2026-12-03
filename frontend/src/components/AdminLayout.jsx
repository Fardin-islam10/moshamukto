import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowLeft, LayoutDashboard, ListChecks, Map, RotateCcw, ShieldAlert } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { Logo } from './ui.jsx'
import { PrototypeBanner, SkipLink, useDocumentTitle } from './Layout.jsx'

// Admin console layout (demo): sidebar on desktop, tabs on mobile.
// There is no sign-in in the prototype; the console says so on every page.

const ITEMS = [
  { to: '/admin', key: 'admin.nav.dashboard', Icon: LayoutDashboard, end: true },
  { to: '/admin/actions', key: 'admin.nav.actions', Icon: ListChecks },
  { to: '/map', key: 'admin.nav.map', Icon: Map },
]

export default function AdminLayout() {
  const { t } = useTranslation()
  const { resetDemoData } = useReports()
  const notify = useToast()
  useDocumentTitle()

  const reset = async () => {
    if (!window.confirm(t('dashboard.resetConfirm'))) return
    await resetDemoData()
    notify('notify.dataReset')
  }

  const itemClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-teal-500/15 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'
    }`

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <div className="flex flex-1">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-navy-900 px-4 py-5 lg:flex">
          <Link to="/" className="px-2" aria-label={t('nav.homeAria')}>
            <Logo inverted />
          </Link>
          <p className="mt-6 px-3 text-xs font-semibold text-slate-500">{t('admin.consoleLabel')}</p>
          <nav aria-label={t('admin.navLabel')} className="mt-2 flex flex-col gap-1">
            {ITEMS.map(({ to, key, Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={itemClass}>
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                {t(key)}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto space-y-3">
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs text-amber-200">
              <ShieldAlert className="mb-1 h-4 w-4" aria-hidden="true" />
              {t('admin.noSignIn')}
            </div>
            <button type="button" onClick={reset} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white">
              <RotateCcw className="h-[18px] w-[18px]" aria-hidden="true" />
              {t('dashboard.reset')}
            </button>
            <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white">
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
              {t('admin.backToSite')}
            </Link>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <PrototypeBanner />
          {/* Top bar */}
          <header className="sticky top-0 z-[900] border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-navy-800 dark:bg-navy-950/90">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
              <Link to="/" className="min-w-0 lg:hidden" aria-label={t('nav.homeAria')}>
                <Logo compact />
              </Link>
              <p className="hidden truncate text-sm font-medium text-slate-500 sm:block lg:hidden dark:text-slate-400">{t('admin.consoleLabel')}</p>
              <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 lg:inline dark:bg-amber-400/15 dark:text-amber-300">
                {t('admin.demoChip')}
              </span>
              <div className="ml-auto flex items-center gap-2">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>
            </div>
            {/* Tabs (mobile and tablet) */}
            <nav aria-label={t('admin.navLabel')} className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
              {ITEMS.map(({ to, key, Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-navy-950 text-white dark:bg-teal-500 dark:text-navy-950' : 'text-slate-600 dark:text-slate-300'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {t(key)}
                </NavLink>
              ))}
              <button type="button" onClick={reset} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t('dashboard.reset')}
              </button>
            </nav>
          </header>

          <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
