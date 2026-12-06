import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { HomePage } from './pages/HomePage'
import { ProductsPage, ProductDetailPage } from './pages/ProductsPage'
import { StudioPage, InquiryPage, FAQPage, WorkPage, ServicesPage, ExperiencePage, NotFoundPage } from './pages/InformationPages'
import { loadCatalog } from './services/api'
import type { CatalogData } from './types'
import { CartProvider } from './context/CartContext'
import { CartPage, CheckoutPage, BulkOrderPage } from './pages/OrderPages'
import { usePageMotion } from './hooks/usePageMotion'
import { AuthProvider } from './context/AuthProvider'
import { ThemeProvider } from './context/ThemeProvider'
import { RequireAuth } from './components/auth/RequireAuth'
import { PrivacyPage } from './pages/PrivacyPage'
import './workspace.css'

const NFCShowcasePage=lazy(()=>import('./pages/NFCShowcasePage'))
const LoginPage=lazy(()=>import('./pages/LoginPage').then(module=>({default:module.LoginPage})))
const AccountPage=lazy(()=>import('./pages/AccountPage').then(module=>({default:module.AccountPage})))
const AdminPage=lazy(()=>import('./pages/AdminPage').then(module=>({default:module.AdminPage})))

function Site() {
  const [data, setData] = useState<CatalogData | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const location = useLocation()
  const ready=Boolean(data)
  usePageMotion(location.pathname, ready)

  useEffect(() => {
    let active = true
    loadCatalog().then(result => { if (active) { setData(result); setError(false) } })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [attempt])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (location.hash) {
      const id = requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView())
      return () => cancelAnimationFrame(id)
    }
  }, [location.pathname, location.hash, ready])

  const retry = () => { setError(false); setAttempt(value => value + 1) }
  const status = { data, error, retry }
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <Navbar/>
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<div className="api-status" role="status">Opening your workspace…</div>}><Routes>
        <Route path="/" element={<HomePage/>}/>
        <Route path="/nfc" element={<Suspense fallback={<div className="api-status" role="status">Opening the exhibition…</div>}><NFCShowcasePage {...status}/></Suspense>}/>
        <Route path="/products" element={<ProductsPage {...status}/>}/>
        <Route path="/products/:slug" element={<ProductDetailPage key={location.pathname} {...status}/>}/>
        <Route path="/services" element={<ServicesPage/>}/>
        <Route path="/experience" element={<ExperiencePage/>}/>
        <Route path="/studio" element={<StudioPage {...status}/>}/>
        <Route path="/contact" element={<Navigate to="/studio#connect" replace/>}/>
        <Route path="/login" element={<LoginPage/>}/>
        <Route path="/privacy" element={<PrivacyPage/>}/>
        <Route path="/account" element={<RequireAuth><AccountPage/></RequireAuth>}/>
        <Route path="/admin" element={<RequireAuth admin><AdminPage/></RequireAuth>}/>
        <Route path="/cart" element={<RequireAuth><CartPage {...status}/></RequireAuth>}/>
        <Route path="/checkout" element={<RequireAuth><CheckoutPage {...status}/></RequireAuth>}/>
        <Route path="/bulk-order" element={<BulkOrderPage {...status}/>}/>
        <Route path="/inquiry" element={<InquiryPage {...status}/>}/>
        <Route path="/faq" element={<FAQPage {...status}/>}/>
        <Route path="/work" element={<WorkPage {...status}/>}/>
        <Route path="*" element={<NotFoundPage/>}/>
      </Routes></Suspense>
    </main>
    <Footer/>
  </>
}

export default function App() {
  return <BrowserRouter><ThemeProvider><AuthProvider><CartProvider><Site/></CartProvider></AuthProvider></ThemeProvider></BrowserRouter>
}

