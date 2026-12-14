import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { Loading } from './components/ui.jsx'
import { TourProvider } from './components/GuidedTour.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'

// Public pages use <Layout>; the open admin demo uses <AdminLayout>; real
// reports need a sign-in and use <StaffArea>. Map (Leaflet) and charts (Recharts) are large, so those
// pages load on demand and are then preloaded in the background.
const loaders = {
  report: () => import('./pages/ReportSite.jsx'),
  map: () => import('./pages/MapPage.jsx'),
  about: () => import('./pages/About.jsx'),
  track: () => import('./pages/TrackReport.jsx'),
  cities: () => import('./pages/ForCities.jsx'),
  admin: () => import('./components/AdminLayout.jsx'),
  dashboard: () => import('./pages/Dashboard.jsx'),
  actions: () => import('./pages/ActionCenter.jsx'),
  staff: () => import('./components/StaffArea.jsx'),
}
const ReportSite = lazy(loaders.report)
const MapPage = lazy(loaders.map)
const About = lazy(loaders.about)
const TrackReport = lazy(loaders.track)
const ForCities = lazy(loaders.cities)
const AdminLayout = lazy(loaders.admin)
const Dashboard = lazy(loaders.dashboard)
const ActionCenter = lazy(loaders.actions)
const StaffArea = lazy(loaders.staff)

export default function App() {
  useEffect(() => {
    const preload = () => Object.values(loaders).forEach((load) => load())
    const id = 'requestIdleCallback' in window ? window.requestIdleCallback(preload) : setTimeout(preload, 1500)
    return () => ('cancelIdleCallback' in window ? window.cancelIdleCallback(id) : clearTimeout(id))
  }, [])

  return (
    <ErrorBoundary>
      <TourProvider>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="report" element={<ReportSite />} />
            <Route path="map" element={<MapPage />} />
            <Route path="about" element={<About />} />
            <Route path="track" element={<TrackReport />} />
            <Route path="for-cities" element={<ForCities />} />
            {/* Old address from the Day 2 prototype */}
            <Route path="dashboard" element={<Navigate to="/admin" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="actions" element={<ActionCenter />} />
          </Route>
          <Route path="staff" element={<StaffArea />}>
            <Route index element={<ActionCenter />} />
            <Route path="dashboard" element={<Dashboard />} />
          </Route>
        </Routes>
      </Suspense>
      </TourProvider>
    </ErrorBoundary>
  )
}
