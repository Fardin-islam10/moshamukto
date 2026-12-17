import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ReportsContext, useReports } from './ReportsContext.jsx'
import * as api from '../services/staffApi.js'

// Gives the shared admin screens real reports from the API, in the same shape
// as the sample data. Used only inside the signed-in staff area.

// New reports appear without a refresh. This also keeps the free server awake.
const REFRESH_MS = 20_000

export default function StaffReportsProvider({ me, onSignedOut, children }) {
  const { areas, areaById } = useReports()
  const [all, setReports] = useState([])
  const [officers, setOfficers] = useState([])
  const [state, setState] = useState('loading') // 'loading' | 'ready' | 'failed'
  // Counts changes made here, so an older list cannot overwrite a newer change.
  const changes = useRef(0)

  // Any answer saying the sign-in is no longer valid ends the session.
  const guard = useCallback(
    async (call) => {
      try {
        return await call()
      } catch (error) {
        if (['not_signed_in', 'not_staff'].includes(error.code)) onSignedOut(error.code)
        throw error
      }
    },
    [onSignedOut],
  )

  const reload = useCallback(async () => {
    const before = changes.current
    try {
      const list = await guard(api.getReports)
      if (before === changes.current) setReports(list)
      setState('ready')
    } catch {
      // Keep showing the last list if a later refresh fails.
      setState((current) => (current === 'ready' ? 'ready' : 'failed'))
    }
  }, [guard])

  useEffect(() => {
    reload()
    guard(api.getOfficers).then(setOfficers, () => {})
    const timer = setInterval(() => document.visibilityState === 'visible' && reload(), REFRESH_MS)
    return () => clearInterval(timer)
  }, [reload, guard])

  const change = useCallback(
    async (call) => {
      try {
        const updated = await guard(call)
        changes.current++
        setReports((list) => list.map((r) => (r.key === updated.key ? updated : r)))
      } catch (error) {
        // Someone else got there first: show what is true now.
        if (error.code === 'status_not_allowed') await reload()
        throw error
      }
    },
    [guard, reload],
  )

  const value = useMemo(() => {
    // Reports joined to another one are not work of their own, so the lists and
    // figures leave them out. They appear inside their main report.
    const reports = all.filter((r) => !r.duplicateOf)
    const keyOf = (id) => all.find((r) => r.id === id).key
    return {
      isSample: false,
      actionsPath: '/staff',
      reports,
      joined: all.filter((r) => r.duplicateOf),
      areas,
      areaById,
      state,
      reload,
      officers: officers.map((o) => ({ id: o.id, name: o.displayName })),
      canReview: ['reviewer', 'admin'].includes(me.role),
      canAssign: ['officer', 'admin'].includes(me.role),
      updateReportStatus: (id, status, note) => change(() => api.reviewReport(keyOf(id), status, note)),
      assignAction: (id, action) => change(() => api.assignAction(keyOf(id), action)),
      updateActionStatus: (id, actionId, status, photo) =>
        change(() => (status === 'done' ? api.finishAction(actionId, photo) : api.startAction(actionId))),
      decideCleanUp: (cleanUpId, decision) => change(() => api.decideCleanUp(cleanUpId, decision)),
      joinReports: async (id, mainId) => {
        await change(() => api.joinReports(keyOf(id), mainId && keyOf(mainId)))
        await reload() // reports joined earlier may have moved too
      },
      loadResidentPhoto: (cleanUp) => guard(() => api.getResidentPhoto(cleanUp.id)),
      loadPhoto: (report) => guard(() => api.getPhoto(report.key)),
      loadAfterPhoto: (action) => guard(() => api.getAfterPhoto(action.id)),
    }
  }, [all, areas, areaById, state, reload, officers, me.role, change, guard])

  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>
}
