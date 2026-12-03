import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Droplets, FlaskConical, Menu, X } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import LanguageSwitcher from './LanguageSwitcher.jsx'

const NAV_ITEMS = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/report', key: 'nav.report' },
  { to: '/map', key: 'nav.map' },
  { to: '/dashboard', key: 'nav.dashboard' },
  { to: '/about', key: 'nav.about' },
]

export default function Layout() {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  // Close the mobile menu after navigating.
  useEffect(() => setMenuOpen(false), [location.pathname])

  // Page title follows the language too.
  useEffect(() => {
    document.title = t('app.name')
  }, [t])

  const linkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium ${
      isActive ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-slate-100'
    }`

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[1100] focus:rounded focus:bg-white focus:px-3 focus:py-2">
        {t('nav.skipToContent')}
      </a>

      <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-950">
        <FlaskConical className="mr-1.5 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
        {t('banner.prototype')}
      </div>

      <header className="sticky top-0 z-[900] border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          <Link to="/" className="flex min-w-0 items-center gap-1.5 font-bold text-teal-800 sm:gap-2">
            <Droplets className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span className="truncate text-[15px] sm:text-base">{t('app.name')}</span>
          </Link>

          <nav aria-label={t('nav.label')} className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-menu" aria-label={t('nav.label')} className="border-t border-slate-200 px-4 py-2 lg:hidden">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                  {t(item.key)}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.team')}</p>
          <p>
            {t('footer.mapData')} ·{' '}
            <a
              className="underline hover:text-slate-900"
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              {t('footer.osm')}
            </a>
          </p>
        </div>
      </footer>
    </div>
  )
}
