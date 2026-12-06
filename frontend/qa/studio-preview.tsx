// Development-only visual fixture. Not imported by the production application.
import {createRoot} from 'react-dom/client'
import {MemoryRouter,Routes,Route} from 'react-router-dom'
import {AxiosError} from 'axios'
import {AuthContext} from '../src/context/useAuth'
import {ThemeProvider} from '../src/context/ThemeProvider'
import {AdminLayout} from '../src/pages/admin/AdminLayout'
import {DashboardPage} from '../src/pages/admin/DashboardPage'
import {CatalogManager} from '../src/pages/admin/CatalogManager'
import {PeopleManager} from '../src/pages/admin/PeopleManager'
import {api} from '../src/services/api'
import products from '../../backend/src/data/products.json'
import services from '../../backend/src/data/services.json'
import branding from '../../backend/src/data/branding.json'
import '../src/index.css'
import '../src/workspace.css'
import '../src/theme.css'
if(!import.meta.env.DEV)throw new Error('Local QA only')
const params=new URLSearchParams(location.search),view=params.has('light-products')?'products':params.get('view')||'dashboard'
const theme=params.get('theme')==='light'||params.has('light-products')?'light':'dark'
localStorage.setItem('bb-theme',theme)
document.documentElement.dataset.theme=theme
const auth={session:{user:{id:'qa-admin',email:'admin@example.test'}},loading:false,configured:true,isAdmin:true,roleLoading:false,roleError:false,refreshRole(){},async signOut(){}}
const entries=[...products.map((content,i)=>({id:content.id,kind:'products',version:0,content,position:i})),...services.map((content,i)=>({id:content.id,kind:'services',version:0,content,position:i})),{id:'branding',kind:'branding',version:0,content:branding,position:0}]
api.defaults.adapter=async config=>{
  if(params.has('error'))throw new AxiosError('QA connection error','ERR_NETWORK',config)
  let data
  if(config.url==='/admin/analytics')data={orders:14,customers:9,openEnquiries:3,availableProducts:4,knownOrderValue:16880,daily:Array.from({length:30},(_,i)=>({day:`2026-11-${String(i+1).padStart(2,'0')}`,orders:i%4===0?2:i%3===0?1:0}))}
  else if(config.url?.startsWith('/admin/catalog/')){
    const kind=config.url.split('/')[3]
    data=entries.filter(row=>kind==='content'?row.kind==='branding':row.kind===kind)
    if(config.method==='put'){
      const body=JSON.parse(config.data),id=config.url.split('/')[4],entry=entries.find(row=>row.id===id)
      if(!entry||entry.version!==body.version)throw new Error('Fixture revision conflict')
      entry.content=body.content;entry.version++;data=entry
    }
  }else if(config.url==='/admin/customers')data={items:[],total:0,page:1,pageSize:25}
  else if(config.url==='/admin/enquiries')data={items:[{id:'fixture-enquiry',name:'Local test studio',email:'test@example.test',phone:'',business:'Synthetic QA enquiry',service_id:'web-digital',message:'Test-only enquiry to review layout and readable long content. This does not represent a real customer or submission.',status:'new',version:0,created_at:'2026-12-07T10:00:00Z'}],total:1,page:1,pageSize:25}
  else throw new Error(`Unknown QA request: ${config.url}`)
  return {data:{data},status:200,statusText:'QA only',headers:{},config}
}
createRoot(document.getElementById('root')!).render(<ThemeProvider><AuthContext.Provider value={auth}><div style={{padding:10,textAlign:'center',fontSize:13,background:'#eee9df',color:'#171717'}}>LOCAL DESIGN CHECK · synthetic activity · no production submissions</div><MemoryRouter initialEntries={[`/admin/${view}`]}><Routes><Route path="/admin" element={<AdminLayout/>}><Route path="dashboard" element={<DashboardPage/>}/><Route path="products" element={<CatalogManager kind="products"/>}/><Route path="services" element={<CatalogManager kind="services"/>}/><Route path="content" element={<CatalogManager kind="content"/>}/><Route path="customers" element={<PeopleManager kind="customers"/>}/><Route path="enquiries" element={<PeopleManager kind="enquiries"/>}/></Route></Routes></MemoryRouter></AuthContext.Provider></ThemeProvider>)
