import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'
import { useTranslation } from './hooks/useTranslation.js'

// Map (Leaflet) and charts (Recharts) are large, so those pages load on
// demand. The home page stays small for slow mobile connections.
const loaders = {
  report: () => import('./pages/ReportSite.jsx'),
  map: () => import('./pages/MapPage.jsx'),
  dashboard: () => import('./pages/Dashboard.jsx'),
  about: () => import('./pages/About.jsx'),
}
const ReportSite = lazy(loaders.report)
const MapPage = lazy(loaders.map)
const Dashboard = lazy(loaders.dashboard)
const About = lazy(loaders.about)

function Loading() {
  const { t } = useTranslation()
  return (
    <p role="status" className="py-16 text-center text-slate-600">
      {t('common.loading')}
    </p>
  )
}

export default function App() {
  // After the first page has rendered, fetch the other pages in the
  // background so later navigation is instant.
  useEffect(() => {
    const preload = () => Object.values(loaders).forEach((load) => load())
    const id = 'requestIdleCallback' in window ? window.requestIdleCallback(preload) : setTimeout(preload, 1500)
    return () => ('cancelIdleCallback' in window ? window.cancelIdleCallback(id) : clearTimeout(id))
  }, [])

  return (
    <ErrorBoundary>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="report" element={<ReportSite />} />
            <Route path="map" element={<MapPage />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
