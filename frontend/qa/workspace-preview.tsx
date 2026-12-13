// Development-only fixtures. Never registered as production routes/authentication.
import {QueryClientProvider} from '@tanstack/react-query'
import {queryClient} from '../src/services/queryClient'
import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route} from 'react-router-dom'
import {AdminLayout} from '../src/pages/admin/AdminLayout'
import {AxiosError} from 'axios'
import {AdminPage} from '../src/pages/AdminPage'
import {LoginPage} from '../src/pages/LoginPage'
import {AccountPage} from '../src/pages/AccountPage'
import {RequireAuth} from '../src/components/auth/RequireAuth'
import {AuthContext} from '../src/context/useAuth'
import {nextStatuses,orderStatuses} from '../src/types/orders'
import {api} from '../src/services/api'
import {ThemeProvider} from '../src/context/ThemeProvider'
import {ThemeToggle} from '../src/components/layout/ThemeToggle'
import '../src/index.css'
import '../src/workspace.css'
import '../src/theme.css'
if(!import.meta.env.DEV) throw new Error('QA fixtures are development only')

const mode=new URLSearchParams(location.search).get('view')||'admin'
const customer={name:'Sample Card Studio',email:'customer@example.test',phone:'9999999999',business:'Sample business',address:'Example address for QA only',city:'Example City',state:'Example State',pincode:'110001',notes:'Matte finish with supplied artwork. This is synthetic fixture data.'}
const orders=Array.from({length:31},(_,index)=>({
 id:`${(0x20000001+index).toString(16)}-0000-4000-8000-${String(index+1).padStart(12,'0')}`,user_id:'fixture-user',
 customer:{...customer,name:index===0?'Sample Card Studio':`Sample Customer ${String(index+1).padStart(2,'0')}`},
 items:[{productId:'premium-nfc-card',variantId:'two-qr',name:'Premium NFC Card',variant:'2 QR Codes',image:'/products/charcoal/card-brand-gloss.png',quantity:index===0?2:index%4+1,additionalQr:1,destination:'Instagram',unitPrice:400}],
 estimate:{base:(index===0?2:index%4+1)*400,qrMin:(index===0?2:index%4+1)*50,qrMax:(index===0?2:index%4+1)*100,quoteRequired:false,currency:'INR'},
 status:index===0?'new':orderStatuses[index%orderStatuses.length],bulk:index%3===0,customer_note:'',version:0,
 created_at:new Date(Date.UTC(2026,10,28,10,0)-index*3600000).toISOString(),updated_at:'2026-11-28T10:00:00Z',
}))
const history=[]
let offline=false
api.defaults.adapter=async config=>{
 const fail=(status,message)=>{throw new AxiosError(message,'ERR_BAD_RESPONSE',config,undefined,{data:{error:{message}},status,statusText:'Fixture response',headers:{},config})}
 if(offline)fail(503,'Test connection unavailable. Retry when the fixture is online.')
 let data
 if(config.url==='/account')data={id:'fixture-user',email:'admin@example.test',isAdmin:mode!=='denied'}
 else if(config.url.startsWith('/admin/finance/orders/')){
  const order=orders.find(o=>o.id===config.url.split('/')[4])||orders[0],quantity=order.items[0].quantity,revenue=quantity*40000+12000,cost=quantity*11000+8100,cogs=quantity*10000
  data={record:{version:0,recognized_at:order.status==='completed'?order.updated_at:null,source:'created',document:{lines:[{index:0,productId:'premium-nfc-card',variantId:'two-qr',name:'Premium NFC Card',quantity,unitRevenue:40000,manufacturing:10000,packaging:1000,additional:0,costVersion:0}],discount:0,shippingRevenue:12000,shippingCost:8000,processingFee:100,orderAdditional:0}},metrics:{revenue,cost,cogs,grossProfit:revenue-cogs,contributionProfit:revenue-cost,grossMargin:(revenue-cogs)/revenue*100,contributionMargin:(revenue-cost)/revenue*100,netProfit:null},contributions:[{line_index:0,product_id:'premium-nfc-card',name:'Premium NFC Card',quantity,unit_revenue:40000,revenue,cost,cogs,gross_profit:revenue-cogs,profit:revenue-cost,discount_share:0,shipping_revenue_share:12000,fulfillment_share:8100}]}
 }
 else if(config.method==='patch'){
  const order=orders.find(order=>config.url===`/admin/orders/${order.id}`),body=JSON.parse(config.data)
  if(!order)fail(404,'Order not found.')
  if(order.version!==body.version||!nextStatuses[order.status].includes(body.status))fail(409,'This order changed, or that transition is unavailable. Refresh and try again.')
  history.push({id:String(history.length+1),order_id:order.id,from_status:order.status,to_status:body.status,note:body.note,actor_id:'fixture-admin',created_at:new Date().toISOString()})
  order.status=body.status;order.customer_note=body.note;order.version++;data={...order}
 }else if(config.url.endsWith('/history'))data=history.filter(event=>config.url===`/admin/orders/${event.order_id}/history`)
 else if(config.url==='/orders')data=orders.slice(0,3)
 else if(config.url==='/admin/summary'){
  const counts=Object.fromEntries(orderStatuses.map(status=>[status,orders.filter(order=>order.status===status).length]))
  data={counts,total:orders.length}
 }else if(config.url==='/admin/orders'){
  const p=config.params||{},search=(p.search||'').toLowerCase(),page=Number(p.page)||1
  const visible=orders.filter(order=>(!p.status||p.status==='all'||order.status===p.status)&&(!p.type||p.type==='all'||order.bulk===(p.type==='bulk'))&&(!search||[order.id,...Object.values(order.customer)].some(value=>String(value).toLowerCase().includes(search))))
  data={orders:visible.slice((page-1)*25,page*25).map(order=>({...order})),total:visible.length,page,pageSize:25}
 }else fail(404,'Unknown fixture request.')
 return {data:{data},status:200,statusText:'OK',headers:{},config}
}
const auth={session:mode==='login'?null:{user:{id:'fixture-user',email:'admin@example.test'}},loading:false,configured:true,isAdmin:mode!=='denied',roleLoading:false,roleError:false,refreshRole(){},async signOut(){}}
export function WorkspacePreview(){
 const [unavailable,setUnavailable]=useState(false)
 return <BrowserRouter><QueryClientProvider client={queryClient}><ThemeProvider><AuthContext.Provider value={auth}>
  <header style={{padding:'15px 5%',background:'#eee9df',color:'#14231b',display:'flex',gap:20,flexWrap:'wrap',alignItems:'center',font:'14px/1.5 DM Sans,sans-serif'}}><strong>Development preview · synthetic orders · no real submissions</strong><a href="?view=admin">Admin</a><a href="?view=account">Customer account</a><a href="?view=denied">Access denied</a><button onClick={()=>{offline=!offline;setUnavailable(offline)}}>{unavailable?'Restore test connection':'Simulate connection failure'}</button><button onClick={()=>{orders[0].version++;orders[0].status='accepted'}}>Simulate concurrent update</button></header>
  <ThemeToggle/>
  {mode==='login'?<LoginPage/>:mode==='account'?<AccountPage/>:<Routes><Route element={<RequireAuth admin><AdminLayout/></RequireAuth>}><Route path="*" element={<AdminPage/>}/></Route></Routes>}
 </AuthContext.Provider></ThemeProvider></QueryClientProvider></BrowserRouter>
}
createRoot(document.getElementById('root')).render(<WorkspacePreview/>)
