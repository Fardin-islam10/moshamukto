import { useCallback, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { LayoutDashboard, ListChecks, LogOut, Map, RefreshCw, UserRound } from 'lucide-react'
import ConsoleLayout from './ConsoleLayout.jsx'
import { useDocumentTitle } from './Layout.jsx'
import { EmptyState, Loading } from './ui.jsx'
import StaffReportsProvider from '../context/StaffReportsProvider.jsx'
import { useReports } from '../context/ReportsContext.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import StaffSignIn from '../pages/StaffSignIn.jsx'
import { isSignedIn, signOut } from '../services/auth.js'
import { getMe } from '../services/staffApi.js'

const ITEMS = [
  { to: '/staff', key: 'admin.nav.actions', Icon: ListChecks, end: true },
  { to: '/staff/dashboard', key: 'admin.nav.dashboard', Icon: LayoutDashboard },
  { to: '/map', key: 'admin.nav.map', Icon: Map },
]

// The signed-in area with real reports. The open demo is at /admin.
export default function StaffArea() {
  const { t } = useTranslation()
  useDocumentTitle()
  const [signedIn, setSignedIn] = useState(isSignedIn)
  const [notice, setNotice] = useState(null)
  const [me, setMe] = useState(null)
  const [failed, setFailed] = useState(false)

  const leave = useCallback((reason = null) => {
    signOut()
    setMe(null)
    setNotice(reason)
    setSignedIn(false)
  }, [])

  const loadMe = useCallback(() => {
    setFailed(false)
    getMe().then(setMe, (error) => {
      if (['not_signed_in', 'not_staff'].includes(error.code)) leave(error.code)
      else setFailed(true)
    })
  }, [leave])

  useEffect(() => {
    if (signedIn) loadMe()
  }, [signedIn, loadMe])

  if (!signedIn) return <StaffSignIn notice={notice} onSignedIn={() => setSignedIn(true)} />
  if (!me) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        {failed ? (
          <EmptyState title={t('staff.loadFailed')} text={t('track.error.unreachable')}>
            <button type="button" onClick={loadMe} className="btn-primary">
              {t('staff.retry')}
            </button>
          </EmptyState>
        ) : (
          <div className="text-center">
            <Loading />
            <p className="muted text-sm">{t('staff.waking')}</p>
          </div>
        )}
      </div>
    )
  }
  return (
    <StaffReportsProvider me={me} onSignedOut={leave}>
      <StaffConsole me={me} onSignOut={() => leave()} />
    </StaffReportsProvider>
  )
}

function StaffConsole({ me, onSignOut }) {
  const { t } = useTranslation()
  const { state, reload } = useReports()
  return (
    <ConsoleLayout
      items={ITEMS}
      title={t('staff.consoleLabel')}
      chip={
        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-teal-500/15 px-2.5 py-1 text-xs font-medium text-teal-800 dark:text-teal-300">
          <UserRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {me.displayName} · {t(`staff.role.${me.role}`)}
          </span>
        </span>
      }
      notice={t('staff.privacyNotice')}
      actions={[
        { key: 'refresh', label: t('staff.refresh'), Icon: RefreshCw, onClick: reload },
        { key: 'signOut', label: t('staff.signOut'), Icon: LogOut, onClick: onSignOut },
      ]}
    >
      {state === 'loading' ? (
        <Loading />
      ) : state === 'failed' ? (
        <EmptyState title={t('staff.loadFailed')} text={t('track.error.unreachable')}>
          <button type="button" onClick={reload} className="btn-primary">
            {t('staff.retry')}
          </button>
        </EmptyState>
      ) : (
        <Outlet />
      )}
    </ConsoleLayout>
  )
}
