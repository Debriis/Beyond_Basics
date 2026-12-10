import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Captcha } from '../components/auth/Captcha'
import { api, apiError } from '../services/api'
import { CatalogStatus } from './ProductsPage'
import type { DataPageProps } from './ProductsPage'
import { usePageTitle } from '../hooks/usePageTitle'
export function ProjectPage({data,error,retry}:DataPageProps) {
  usePageTitle('Build your brand')
  const [params]=useSearchParams()
  const [form,setForm]=useState({name:'',email:'',phone:'',business:'',serviceId:params.get('service')||'',message:''})
  const [token,setToken]=useState(''),[reset,setReset]=useState(0),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[failure,setFailure]=useState('')
  const key=useRef(crypto.randomUUID())
  if(!data)return <CatalogStatus error={error} retry={retry} variant="form"/>
  const services=data.services.filter(service=>service.available)
  const selected=services.some(s=>s.id===form.serviceId)?form.serviceId:services[0]?.id||''
  const update=(field:keyof typeof form,value:string)=>{setForm(current=>({...current,[field]:value}));key.current=crypto.randomUUID()}
  async function submit(event:FormEvent){event.preventDefault();if(busy||!token||!selected)return;setBusy(true);setFailure('');try{await api.post('/enquiries',{...form,serviceId:selected,captchaToken:token},{headers:{'Idempotency-Key':key.current}});setSent(true)}catch(error){setFailure(apiError(error))}finally{setBusy(false);setToken('');setReset(v=>v+1)}}
  return <section className="route-page project-page"><header className="page-heading"><h1>LET’S CREATE<br/>SOMETHING.</h1><p>Bring the idea. We’ll help shape what comes next.</p></header><div className="project-layout"><div><h2>Your next chapter starts here.</h2><p>A visual identity, a campaign, a digital experience—or the whole picture. Tell us what you’re working towards.</p><p>Custom creative work is quoted around your scope. No payment is collected here.</p><Link className="text-button" to="/services">Explore Our Services</Link></div>{sent?<div className="workspace-panel" role="status"><h2>Your idea is with us.</h2><p>The studio has received your enquiry and can follow up using the details you provided.</p><Link className="primary-link" to="/studio">Meet the studio</Link></div>:!services.length?<div className="workspace-panel"><h2>Let’s discuss it directly.</h2><p>Project categories are being updated.</p><Link className="primary-link" to="/studio#connect">Contact the studio</Link></div>:<form className="order-form" onSubmit={submit}><label>Your name<input autoComplete="name" required maxLength={100} value={form.name} onChange={e=>update('name',e.target.value)}/></label><label>Email address<input type="email" autoComplete="email" required maxLength={150} value={form.email} onChange={e=>update('email',e.target.value)}/></label><div className="field-row"><label>Phone (optional)<input type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={e=>update('phone',e.target.value)}/></label><label>Business (optional)<input autoComplete="organization" maxLength={120} value={form.business} onChange={e=>update('business',e.target.value)}/></label></div><label>What are we creating?<select value={selected} onChange={e=>update('serviceId',e.target.value)}>{services.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Tell us about the project<textarea required maxLength={3000} rows={6} value={form.message} onChange={e=>update('message',e.target.value)}/></label><p>Your details are shared with the studio to respond to this enquiry. <Link to="/privacy">Privacy</Link></p><Captcha onToken={setToken} action="enquiry" resetKey={reset}/>{failure&&<p className="workspace-error" role="alert">{failure}</p>}<button className="solid-button" disabled={busy||!token||!selected}>{busy?'Sending…':'Discuss Your Project'}</button></form>}</div></section>
}
