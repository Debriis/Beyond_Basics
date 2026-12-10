import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Package, ClipboardList, Users, Layers, MessageSquare, FileText, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { ThemeToggle } from '../../components/layout/ThemeToggle'
import { BrandWordmark } from '../../components/brand/BrandWordmark'
import './admin.css'
const entries=[['Dashboard','dashboard',LayoutDashboard],['Orders','orders',ClipboardList],['Products & pricing','products',Package],['Customers','customers',Users],['Services','services',Layers],['Enquiries','enquiries',MessageSquare],['Website content','content',FileText]] as const
export function AdminLayout(){
  const auth=useAuth(),navigate=useNavigate()
  const [open,setOpen]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  async function logout(){setBusy(true);try{await auth.signOut();navigate('/admin/login',{replace:true})}catch{setError('Could not sign out. Please retry.')}finally{setBusy(false)}}
  return <div className="admin-workspace"><aside className="admin-sidebar" data-open={open}><Link className="wordmark" to="/admin/dashboard" aria-label="Beyond Basic studio dashboard"><BrandWordmark/></Link><nav aria-label="Studio administration">{entries.map(([label,path,Icon])=><NavLink key={path} to={`/admin/${path}`} onClick={()=>setOpen(false)}><Icon size={18}/>{label}</NavLink>)}</nav><div className="admin-sidebar-bottom"><Link to="/">View website</Link><button onClick={logout} disabled={busy}><LogOut size={17}/>{busy?'Signing out…':'Log out'}</button>{error&&<p role="alert">{error}</p>}</div></aside><div className="admin-main"><header className="admin-topbar"><button className="admin-mobile-menu" aria-expanded={open} aria-label={open?'Close admin navigation':'Open admin navigation'} onClick={()=>setOpen(v=>!v)}>{open?<X size={21}/>:<Menu size={21}/>}</button><span>Studio workspace</span><div><span>{auth.session?.user.email}</span><ThemeToggle/></div></header><main id="main" tabIndex={-1}><Outlet/></main></div></div>
}
