// Development-only visual fixture. Not imported by the production application.
import {QueryClientProvider} from '@tanstack/react-query'
import {queryClient} from '../src/services/queryClient'
import {financeRange} from '../src/utils/finance'
import {dateRange} from '../src/utils/dashboard'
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
  if(params.has('slow'))await new Promise(resolve=>setTimeout(resolve,5000))
  let data
  const history={...financeRange(),unrecognizedOrders:2,months:Array.from({length:6},(_,i)=>({month:`2026-${String(i+7).padStart(2,'0')}-01`,period_start:`2026-${String(i+7).padStart(2,'0')}-01`,period_end:`2026-${String(i+7).padStart(2,'0')}-28`,orders:i+2,revenue:(i+2)*120000,cost:i===3?null:(i+2)*70000,grossProfit:(i+2)*70000,contributionProfit:i===3?null:(i+2)*50000,grossMargin:58.33,contributionMargin:i===3?null:41.67,knownRevenue:(i+2)*120000,missingRevenue:0,missingCost:i===3?1:0,closed:i<5,changes:{revenue:i?20:null,cost:i?15:null,grossProfit:i?20:null},marginChange:i?1.25:null}))}
  history.months.forEach((month,i)=>{
    const previous=history.months[i-1]
    month.period_end=i===5?'2026-12-10':new Date(Date.UTC(2026,i+7,0)).toISOString().slice(0,10)
    const comparable=Boolean(previous&&month.closed&&previous.closed)
    month.changes={revenue:comparable?(month.revenue-previous.revenue)/previous.revenue*100:null,cost:comparable&&month.cost!==null&&previous.cost!==null?(month.cost-previous.cost)/previous.cost*100:null,grossProfit:comparable?(month.grossProfit-previous.grossProfit)/previous.grossProfit*100:null}
    month.marginChange=comparable?month.grossMargin-previous.grossMargin:null
  })
  if(config.url==='/admin/finance/monthly')data=history
  else if(config.url?.startsWith('/admin/finance/products/')){
    const product=products.find(p=>p.id===config.url.split('/')[4])||products[0]
    data={id:product.id,name:product.name,history,variants:product.variants.map(v=>({id:v.id,name:v.name,sellingPrice:v.price===null?null:v.price*100,cost:{manufacturing:12000,packaging:1500,shipping:4000,additional:500,target_margin:3000,version:0},economics:{totalCost:18000,profit:v.price===null?null:v.price*100-18000,margin:v.price===null?null:(v.price*100-18000)/(v.price*100)*100,breakEven:18000,recommendedPrice:25715,maxDiscount:v.price===null?null:Math.max(0,v.price*100-18000),maxDiscountPercent:v.price===null?null:Math.max(0,v.price*100-18000)/(v.price*100)*100,missing:[]}}))}
    if(config.method==='put')data={version:1}
  }
  else if(config.url==='/admin/dashboard'){
    const range=dateRange(30),daily=Array.from({length:30},(_,i)=>{const d=new Date(range.from);d.setUTCDate(d.getUTCDate()+i);return {day:d.toISOString().slice(0,10),orders:i%4===0?2:i%3===0?1:0,value:i%4===0?1640:i%3===0?520:0}})
    data={...range,timezone:'Asia/Kolkata',orders:params.has('empty')?0:24,customers:9,openEnquiries:3,availableProducts:4,knownOrderValue:16880,quoteRequired:3,counts:params.has('empty')?{}:{new:7,accepted:4,in_production:6,ready:2,completed:3,cancelled:1,declined:1},unavailableProducts:[],daily:params.has('empty')?daily.map(d=>({...d,orders:0,value:0})):daily,recent:params.has('empty')?[]:Array.from({length:5},(_,i)=>({id:`a0000000-0000-4000-8000-00000000000${i}`,name:['Test Studio','Local Design Co.','Example Collective','Test Customer','Example Bakery'][i],status:['new','accepted','in_production','ready','completed'][i],bulk:i%2===0,created_at:new Date().toISOString(),value:520+i*350,quoteRequired:i===3,units:i+1})),topProducts:params.has('empty')?[]:products.map((p,i)=>({id:p.id,name:p.name,units:12-i*2,requests:8-i}))}
  }else if(config.url==='/admin/analytics')data={orders:14,customers:9,openEnquiries:3,availableProducts:4,knownOrderValue:16880,daily:Array.from({length:30},(_,i)=>({day:`2026-11-${String(i+1).padStart(2,'0')}`,orders:i%4===0?2:i%3===0?1:0}))}
  else if(config.url?.startsWith('/admin/catalog/')){
    const kind=config.url.split('/')[3]
    data=entries.filter(row=>kind==='content'?row.kind==='branding':row.kind===kind)
    if(config.method==='put'){
      const body=JSON.parse(config.data),id=config.url.split('/')[4],entry=entries.find(row=>row.id===id)
      if(!entry||entry.version!==body.version)throw new Error('Fixture revision conflict')
      entry.content=body.content;entry.version++;data=entry
    }
  }else if(config.url==='/admin/customers')data={items:params.has('empty')?[]:[{user_id:'qa-customer',order_count:3,last_order:'2026-12-07T10:00:00Z',customer:{name:'Local test studio',business:'Synthetic QA customer',email:'test@example.test',phone:''}}],total:params.has('empty')?0:1,page:1,pageSize:25}
  else if(config.url==='/admin/enquiries')data={items:[{id:'fixture-enquiry',name:'Local test studio',email:'test@example.test',phone:'',business:'Synthetic QA enquiry',service_id:'web-digital',message:'Test-only enquiry to review layout and readable long content. This does not represent a real customer or submission.',status:'new',version:0,created_at:'2026-12-07T10:00:00Z'}],total:1,page:1,pageSize:25}
  else throw new Error(`Unknown QA request: ${config.url}`)
  return {data:{data},status:200,statusText:'QA only',headers:{},config}
}
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={queryClient}><ThemeProvider><AuthContext.Provider value={auth}><div style={{padding:10,textAlign:'center',fontSize:13,background:'#eee9df',color:'#171717'}}>LOCAL DESIGN CHECK · synthetic activity · no production submissions</div><MemoryRouter initialEntries={[`/admin/${view}`]}><Routes><Route path="/admin" element={<AdminLayout/>}><Route path="dashboard" element={<DashboardPage/>}/><Route path="products" element={<CatalogManager key="products" kind="products"/>}/><Route path="services" element={<CatalogManager key="services" kind="services"/>}/><Route path="content" element={<CatalogManager key="content" kind="content"/>}/><Route path="customers" element={<PeopleManager key="customers" kind="customers"/>}/><Route path="enquiries" element={<PeopleManager key="enquiries" kind="enquiries"/>}/></Route></Routes></MemoryRouter></AuthContext.Provider></ThemeProvider></QueryClientProvider>)
