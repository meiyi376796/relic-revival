import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Header from './components/Header'
import Footer from './components/Footer'
import AdminLayout from './components/admin/AdminLayout'
import Home from './pages/Home'
import HeritageList from './pages/HeritageList'
import HeritageDetail from './pages/HeritageDetail'
import ArtifactList from './pages/ArtifactList'
import ArtifactDetail from './pages/ArtifactDetail'
import SearchPage from './pages/SearchPage'
import FeedbackPage from './pages/FeedbackPage'
import AboutPage from './pages/AboutPage'
import NotFound from './pages/NotFound'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminOverviewPage from './pages/admin/AdminOverviewPage'
import AdminFeedbackPage from './pages/admin/AdminFeedbackPage'
import AdminHeritagesPage from './pages/admin/AdminHeritagesPage'
import AdminArtifactsPage from './pages/admin/AdminArtifactsPage'
import AdminInheritorsPage from './pages/admin/AdminInheritorsPage'
import AdminRegionsPage from './pages/admin/AdminRegionsPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import { trackPageview } from './lib/api'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Layout() {
  const { pathname } = useLocation()
  // 公开站页面访问打点；后台路由不经此布局，不计入
  useEffect(() => {
    trackPageview(pathname)
  }, [pathname])
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/heritage" element={<HeritageList />} />
          <Route path="/heritage/:id" element={<HeritageDetail />} />
          <Route path="/artifacts" element={<ArtifactList />} />
          <Route path="/artifact/:id" element={<ArtifactDetail />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* 管理后台：独立布局，不带公共 Header/Footer，公开站不放入口 */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="feedback" element={<AdminFeedbackPage />} />
          <Route path="heritages" element={<AdminHeritagesPage />} />
          <Route path="artifacts" element={<AdminArtifactsPage />} />
          <Route path="inheritors" element={<AdminInheritorsPage />} />
          <Route path="regions" element={<AdminRegionsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
        </Route>
        <Route path="/*" element={<Layout />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
