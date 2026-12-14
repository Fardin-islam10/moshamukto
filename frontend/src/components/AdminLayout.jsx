import { Outlet } from 'react-router-dom'
import { LayoutDashboard, ListChecks, Map, RotateCcw } from 'lucide-react'
import ConsoleLayout from './ConsoleLayout.jsx'
import { PrototypeBanner, useDocumentTitle } from './Layout.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

// Open demo of the admin console, on sample data. There is no sign-in here,
// and every page says so. Real reports are in the staff area (StaffArea).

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

  return (
    <ConsoleLayout
      items={ITEMS}
      title={t('admin.consoleLabel')}
      chip={
        <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 lg:inline dark:bg-amber-400/15 dark:text-amber-300">
          {t('admin.demoChip')}
        </span>
      }
      notice={t('admin.noSignIn')}
      banner={<PrototypeBanner />}
      actions={[{ key: 'reset', label: t('dashboard.reset'), Icon: RotateCcw, onClick: reset }]}
    >
      <Outlet />
    </ConsoleLayout>
  )
}
