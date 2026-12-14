import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as service from '../services/reportService.js'

// Shares the sample reports across pages. In the staff area,
// StaffReportsProvider replaces them with real ones for the same screens.

const DEMO_OFFICERS = ['officer-1', 'officer-2', 'officer-3'].map((id) => ({ id }))

export const ReportsContext = createContext(null)

export function ReportsProvider({ children }) {
  const [reports, setReports] = useState([])
  const [areas, setAreas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([service.getReports(), service.getAreas()]).then(([r, a]) => {
      if (cancelled) return
      setReports(r)
      setAreas(a)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const replace = useCallback((updated) => {
    setReports((list) => list.map((r) => (r.id === updated.id ? updated : r)))
    return updated
  }, [])

  const createReport = useCallback(async (input) => {
    const report = await service.createReport(input)
    setReports((list) => [report, ...list])
    return report
  }, [])

  const updateReportStatus = useCallback(
    async (id, status) => replace(await service.updateReportStatus(id, status)),
    [replace],
  )
  const assignAction = useCallback(
    async (id, action) => replace(await service.assignAction(id, action)),
    [replace],
  )
  const updateActionStatus = useCallback(
    async (reportId, actionId, status) => replace(await service.updateActionStatus(reportId, actionId, status)),
    [replace],
  )
  const resetDemoData = useCallback(async () => setReports(await service.resetDemoData()), [])

  const areaById = useMemo(() => Object.fromEntries(areas.map((a) => [a.id, a])), [areas])

  const value = {
    isSample: true,
    actionsPath: '/admin/actions',
    officers: DEMO_OFFICERS,
    canReview: true,
    canAssign: true,
    reports,
    areas,
    areaById,
    loading,
    createReport,
    updateReportStatus,
    assignAction,
    updateActionStatus,
    resetDemoData,
  }
  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>
}

export function useReports() {
  const context = useContext(ReportsContext)
  if (!context) throw new Error('useReports must be used inside <ReportsProvider>')
  return context
}
