import { lazy, Suspense, useEffect } from 'react'
import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { queryClient, queryKeys } from './services/queryClient'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { HomePage } from './pages/HomePage'
import { ProductsPage, ProductDetailPage } from './pages/ProductsPage'
import { StudioPage, InquiryPage, FAQPage, WorkPage, ServicesPage, ExperiencePage, NotFoundPage } from './pages/InformationPages'
import { loadCatalog, loadCatalogSnapshot } from './services/api'
import { catalogNeedsOrigin } from './utils/catalogDelivery'
import { CartProvider } from './context/CartContext'
import { CartPage, CheckoutPage, BulkOrderPage } from './pages/OrderPages'
import { usePageMotion } from './hooks/usePageMotion'
import { AuthProvider } from './context/AuthProvider'
import { ThemeProvider } from './context/ThemeProvider'
import { RequireAuth } from './components/auth/RequireAuth'
import { PrivacyPage } from './pages/PrivacyPage'
import { ProjectPage } from './pages/ProjectPage'
import { DataSkeleton } from './components/ui/DataState'
import { RouteErrorBoundary } from './components/ui/RouteErrorBoundary'
import './workspace.css'

const NFCShowcasePage=lazy(()=>import('./pages/NFCShowcasePage'))
const LoginPage=lazy(()=>import('./pages/LoginPage').then(module=>({default:module.LoginPage})))
const AccountPage=lazy(()=>import('./pages/AccountPage').then(module=>({default:module.AccountPage})))
const AdminPage=lazy(()=>import('./pages/AdminPage').then(module=>({default:module.AdminPage})))
const AdminLayout=lazy(()=>import('./pages/admin/AdminLayout').then(m=>({default:m.AdminLayout})))
const DashboardPage=lazy(()=>import('./pages/admin/DashboardPage').then(m=>({default:m.DashboardPage})))
const CatalogManager=lazy(()=>import('./pages/admin/CatalogManager').then(m=>({default:m.CatalogManager})))
const PeopleManager=lazy(()=>import('./pages/admin/PeopleManager').then(m=>({default:m.PeopleManager})))

function Site() {
  const location = useLocation()
  const adminSurface=location.pathname==='/admin'||location.pathname.startsWith('/admin/')
  const allowSnapshot=import.meta.env.PROD&&!adminSurface&&!catalogNeedsOrigin()
  const snapshot=useQuery({queryKey:queryKeys.catalogSnapshot,queryFn:({signal})=>loadCatalogSnapshot(signal),staleTime:Infinity,gcTime:600_000,retry:false,enabled:allowSnapshot})
  const catalog=useQuery({queryKey:queryKeys.catalog,queryFn:({signal})=>loadCatalog(signal),staleTime:30_000,gcTime:600_000,enabled:!adminSurface})
  const data=catalog.data||(allowSnapshot?snapshot.data:null)||null,error=!data&&catalog.isError&&(!allowSnapshot||snapshot.isError)
  const PageContainer=adminSurface?'div':'main'
  const ready=Boolean(data)
  usePageMotion(location.pathname, ready)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (location.hash) {
      const id = requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView())
      return () => cancelAnimationFrame(id)
    }
  }, [location.pathname, location.hash, ready])

  const retry = () => { void catalog.refetch() }
  const status = { data, error, retry }
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    {!adminSurface&&<Navbar/>}
    <PageContainer id={adminSurface?undefined:'main'} tabIndex={-1}>
      <RouteErrorBoundary key={location.pathname}><Suspense fallback={<div className="workspace-page"><DataSkeleton variant={adminSurface?'dashboard':'form'} label="Opening your workspace"/></div>}><Routes>
        <Route path="/" element={<HomePage {...status}/>}/>
        <Route path="/nfc" element={<Suspense fallback={<div className="route-page"><DataSkeleton variant="detail" label="Opening the exhibition"/></div>}><NFCShowcasePage {...status}/></Suspense>}/>
        <Route path="/products" element={<ProductsPage {...status}/>}/>
        <Route path="/products/:slug" element={<ProductDetailPage key={location.pathname} {...status}/>}/>
        <Route path="/services" element={<ServicesPage {...status}/>}/>
        <Route path="/experience" element={<ExperiencePage/>}/>
        <Route path="/studio" element={<StudioPage {...status}/>}/>
        <Route path="/contact" element={<Navigate to="/studio#connect" replace/>}/>
        <Route path="/login" element={<LoginPage/>}/>
        <Route path="/privacy" element={<PrivacyPage/>}/>
        <Route path="/account" element={<RequireAuth><AccountPage/></RequireAuth>}/>
        <Route path="/admin/login" element={<LoginPage adminPortal/>}/>
        <Route path="/admin" element={<RequireAuth admin><AdminLayout/></RequireAuth>}>
          <Route index element={<Navigate to="dashboard" replace/>}/>
          <Route path="dashboard" element={<DashboardPage/>}/>
          <Route path="orders" element={<AdminPage/>}/>
          <Route path="products" element={<CatalogManager key="products" kind="products"/>}/>
          <Route path="services" element={<CatalogManager key="services" kind="services"/>}/>
          <Route path="content" element={<CatalogManager key="content" kind="content"/>}/>
          <Route path="customers" element={<PeopleManager key="customers" kind="customers"/>}/>
          <Route path="enquiries" element={<PeopleManager key="enquiries" kind="enquiries"/>}/>
          <Route path="*" element={<Navigate to="/admin/dashboard" replace/>}/>
        </Route>
        <Route path="/project" element={<ProjectPage {...status}/>}/>
        <Route path="/cart" element={<RequireAuth><CartPage {...status}/></RequireAuth>}/>
        <Route path="/checkout" element={<RequireAuth><CheckoutPage {...status}/></RequireAuth>}/>
        <Route path="/bulk-order" element={<BulkOrderPage {...status}/>}/>
        <Route path="/inquiry" element={<InquiryPage {...status}/>}/>
        <Route path="/faq" element={<FAQPage {...status}/>}/>
        <Route path="/work" element={<WorkPage {...status}/>}/>
        <Route path="*" element={<NotFoundPage/>}/>
      </Routes></Suspense></RouteErrorBoundary>
    </PageContainer>
    {!adminSurface&&<Footer/>}
  </>
}

export default function App() {
  return <BrowserRouter><QueryClientProvider client={queryClient}><ThemeProvider><AuthProvider><CartProvider><Site/></CartProvider></AuthProvider></ThemeProvider></QueryClientProvider></BrowserRouter>
}

