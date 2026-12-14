import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Camera, FlaskConical, LayoutDashboard, Menu, X } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { Logo } from './ui.jsx'

// Public site layout: top navigation, prototype notice and footer.

const NAV_ITEMS = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/#how-it-works', key: 'nav.howItWorks', hash: true },
  { to: '/map', key: 'nav.map' },
  { to: '/for-cities', key: 'nav.forCities' },
  { to: '/about', key: 'nav.about' },
]

export function PrototypeBanner() {
  const { t } = useTranslation()
  return (
    <div className="bg-navy-950 px-4 py-2 text-center text-xs text-slate-300 sm:text-sm">
      <FlaskConical className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-teal-400" aria-hidden="true" />
      {t('banner.prototype')}
    </div>
  )
}

// Scroll to #anchors after navigation, otherwise to the top of the page.
function useScrollManagement() {
  const { pathname, hash } = useLocation()
  const lastPath = useRef(null)
  useEffect(() => {
    const samePage = pathname === lastPath.current
    lastPath.current = pathname
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) {
        // Glide within a page, but jump when a link opens another page.
        el.scrollIntoView({ behavior: samePage ? 'smooth' : 'auto', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash])
}

export function useDocumentTitle() {
  const { t } = useTranslation()
  useEffect(() => {
    document.title = `${t('app.name')} — ${t('app.tagline')}`
  }, [t])
}

export function SkipLink() {
  const { t } = useTranslation()
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[1100] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-navy-950"
    >
      {t('nav.skipToContent')}
    </a>
  )
}

export default function Layout() {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  useScrollManagement()
  useDocumentTitle()

  useEffect(() => setMenuOpen(false), [location.pathname, location.hash])

  const isActive = (item) =>
    item.hash
      ? location.pathname === '/' && location.hash === '#how-it-works'
      : item.end
        ? location.pathname === '/' && location.hash !== '#how-it-works'
        : location.pathname.startsWith(item.to)

  const linkClass = (item) =>
    `whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors xl:px-3 ${
      isActive(item)
        ? 'text-navy-950 dark:text-white bg-slate-100 dark:bg-navy-800'
        : 'text-slate-600 hover:text-navy-950 dark:text-slate-400 dark:hover:text-white'
    }`

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <PrototypeBanner />

      <header className="sticky top-0 z-[900] border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-navy-800 dark:bg-navy-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="min-w-0" aria-label={t('nav.homeAria')}>
            <Logo />
          </Link>

          <nav aria-label={t('nav.label')} className="ml-3 hidden items-center gap-0.5 lg:flex xl:ml-6 xl:gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.key} to={item.to} className={() => linkClass(item)} aria-current={isActive(item) ? 'page' : undefined}>
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link to="/admin" className="btn-ghost hidden xl:inline-flex">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              {t('nav.adminDemo')}
            </Link>
            <LanguageSwitcher />
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            <Link to="/report" className="btn-primary hidden md:inline-flex">
              <Camera className="h-4 w-4" aria-hidden="true" />
              {t('nav.reportCta')}
            </Link>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-navy-800"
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
          <nav id="mobile-menu" aria-label={t('nav.label')} className="border-t border-slate-200 px-4 pb-4 pt-2 lg:hidden dark:border-navy-800">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink key={item.key} to={item.to} className={() => linkClass(item)}>
                  {t(item.key)}
                </NavLink>
              ))}
              <NavLink to="/admin" className={() => linkClass({ to: '/admin' })}>
                {t('nav.adminDemo')}
              </NavLink>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="sm:hidden">
                <ThemeToggle />
              </div>
              <Link to="/report" className="btn-primary flex-1 md:hidden">
                <Camera className="h-4 w-4" aria-hidden="true" />
                {t('nav.reportCta')}
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

function Footer() {
  const { t } = useTranslation()
  const year = 2026
  const links = [
    { to: '/report', key: 'nav.reportCta' },
    { to: '/track', key: 'nav.track' },
    { to: '/map', key: 'nav.map' },
    { to: '/for-cities', key: 'nav.forCities' },
    { to: '/admin', key: 'nav.adminDemo' },
    { to: '/staff', key: 'nav.staff' },
    { to: '/about', key: 'nav.about' },
  ]
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="muted mt-3 text-sm">{t('footer.about')}</p>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('footer.dataNotice')}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">{t('footer.explore')}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="muted hover:text-navy-950 dark:hover:text-white">
                  {t(l.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">{t('footer.teamTitle')}</p>
          <p className="muted mt-3 text-sm">{t('footer.team')}</p>
          <p className="muted mt-2 text-sm">{t('footer.hackathon')}</p>
        </div>
      </div>
      <div className="border-t border-slate-200 dark:border-navy-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between sm:px-6 dark:text-slate-400">
          <p>{t('footer.copyright', { year })}</p>
          <p>
            {t('footer.mapData')}{' '}
            <a className="underline hover:text-navy-950 dark:hover:text-white" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              {t('footer.osm')}
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
