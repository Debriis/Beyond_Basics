import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Package, ClipboardList, Users, Layers, MessageSquare, FileText, LogOut, Menu, X, PanelLeftClose, PanelLeftOpen, Store } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { ThemeToggle } from '../../components/layout/ThemeToggle'
import { BrandWordmark } from '../../components/brand/BrandWordmark'
import {api} from '../../services/api'
import {queryClient,queryKeys} from '../../services/queryClient'
import {dateRange} from '../../utils/dashboard'
import './admin.css'
const entries=[['Dashboard','dashboard',LayoutDashboard],['Orders','orders',ClipboardList],['Products & pricing','products',Package],['Customers','customers',Users],['Services','services',Layers],['Enquiries','enquiries',MessageSquare],['Website content','content',FileText]] as const
export function AdminLayout(){
  const auth=useAuth(),navigate=useNavigate()
  const [collapsed,setCollapsed]=useState(()=>{try{return localStorage.getItem('bb-admin-collapsed')==='true'}catch{return false}})
  const [open,setOpen]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  function prefetch(path:string){
    if(!auth.isAdmin||!auth.session)return
    const catalog=['products','services','content'].includes(path),resource=catalog?'catalog':path
    const params=path==='dashboard'?{...dateRange(30),status:'all',type:'all'}:path==='orders'?{page:1,status:'all',type:'all',search:''}:catalog?{kind:path}:{page:1}
    const url=catalog?`/admin/catalog/${path}`:`/admin/${path}`
    void queryClient.prefetchQuery({queryKey:queryKeys.private(auth.session.user.id,'admin',resource,params),queryFn:async({signal})=>(await api.get(url,{params,signal})).data.data})
  }
  async function logout(){setBusy(true);try{await auth.signOut();navigate('/admin/login',{replace:true})}catch{setError('Could not sign out. Please retry.')}finally{setBusy(false)}}
  return <div className="admin-workspace" data-collapsed={collapsed}><aside className="admin-sidebar" data-open={open}><Link className="wordmark" to="/admin/dashboard" aria-label="Beyond Basic studio dashboard"><span className="admin-full-brand"><BrandWordmark/></span><span className="admin-compact-brand" aria-hidden="true">BB<span>.</span></span></Link><nav aria-label="Studio administration">{entries.map(([label,path,Icon])=><NavLink key={path} to={`/admin/${path}`} onClick={()=>setOpen(false)} onPointerEnter={()=>prefetch(path)} onFocus={()=>prefetch(path)} title={collapsed?label:undefined}>{collapsed&&<Icon size={18} aria-hidden="true"/>}<span>{label}</span></NavLink>)}</nav><div className="admin-sidebar-bottom"><Link to="/" title="View website" aria-label="View website">{collapsed&&<Store size={17} aria-hidden="true"/>}<span>View website</span></Link><button onClick={logout} disabled={busy} aria-label="Log out">{collapsed&&<LogOut size={17} aria-hidden="true"/>}<span>{busy?'Signing out…':'Log out'}</span></button>{error&&<p role="alert">{error}</p>}</div></aside><div className="admin-main"><header className="admin-topbar"><button className="admin-collapse" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} aria-expanded={!collapsed} onClick={()=>{const next=!collapsed;setCollapsed(next);try{localStorage.setItem('bb-admin-collapsed',String(next))}catch{/* Sidebar remains usable without storage. */}}}>{collapsed?<PanelLeftOpen size={19}/>:<PanelLeftClose size={19}/>}</button><button className="admin-mobile-menu" aria-expanded={open} aria-label={open?'Close admin navigation':'Open admin navigation'} onClick={()=>setOpen(v=>!v)}>{open?<X size={21}/>:<Menu size={21}/>}</button><div><span>{auth.session?.user.email}</span><ThemeToggle/></div></header><main id="main" tabIndex={-1}><Outlet/></main></div></div>
}
