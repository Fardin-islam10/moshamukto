import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'
import { useTranslation } from './hooks/useTranslation.js'

// Map (Leaflet) and charts (Recharts) are large, so those pages load on
// demand. The home page stays small for slow mobile connections.
const ReportSite = lazy(() => import('./pages/ReportSite.jsx'))
const MapPage = lazy(() => import('./pages/MapPage.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const About = lazy(() => import('./pages/About.jsx'))

function Loading() {
  const { t } = useTranslation()
  return <p className="py-16 text-center text-slate-600">{t('common.loading')}</p>
}

export default function App() {
  return (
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
  )
}
