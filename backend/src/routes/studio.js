const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { authenticate, requireAdmin, fail } = require('../middleware/auth');
const { getSupabase } = require('../config/supabase');
const { readCatalog } = require('../services/catalog-store');
const { verifyCaptcha } = require('../services/captcha');
const validate = require('../services/studio-validation');
const { UUID } = require('../services/order');
const { cacheFor, bounded } = require('../services/cache');
const { overviewFilters } = require('../services/dashboard');
const router=Router();
const unavailable=()=>fail(503,'Studio management is temporarily unavailable. Please retry.');
router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.post('/enquiries',rateLimit({windowMs:15*60*1000,limit:8,standardHeaders:'draft-8',legacyHeaders:false}),async(req,res)=>{
  const enquiry=validate.cleanEnquiry(req.body);
  const key=req.get('Idempotency-Key'); if(!UUID.test(key||''))throw fail(400,'Please retry your enquiry.');
  await (req.app.locals.verifyCaptcha||verifyCaptcha)(req.body.captchaToken,'enquiry');
  const services=await readCatalog(req,'services');
  if(!services.some(s=>s.id===enquiry.service_id&&s.available))throw fail(400,'Choose an available service.');
  const db=req.app.locals.studioDb||getSupabase();
  const {error}=await db.from('studio_enquiries').insert({...enquiry,idempotency_key:key});
  if(error&&error.code!=='23505')throw unavailable();
  if(!error)await cacheFor(req).invalidate('enquiries');
  res.status(201).json({data:{received:true}});
});
router.use('/admin',authenticate,requireAdmin);
router.get('/admin/catalog/:kind',async(req,res)=>{
  const kind=req.params.kind;if(!['products','services','content'].includes(kind))throw fail(400,'Invalid collection.');
  let query=req.db.from('studio_catalog').select('*').order('position').order('id');
  query=kind==='content'?query.in('kind',['branding','profile','faqs','socials','projects']):query.eq('kind',kind);
  const {data,error}=await query;if(error)throw unavailable();res.json({data});
});
router.put('/admin/catalog/:kind/:id',async(req,res)=>{
  const {kind,id}=req.params;
  if(!validate.idPattern.test(id)||!Number.isInteger(req.body?.version)||req.body.version< -1)throw fail(400,'Invalid editor revision.');
  const content=kind==='products'?validate.product(req.body.content,id):kind==='services'?validate.service(req.body.content,id):kind==='content'?validate.documentContent(req.body.content,id):null;
  if(content===null)throw fail(400,'Invalid collection.');
  const storedKind=kind==='content'?id:kind;
  // Only the server can write. A database RPC rechecks admin membership and revision atomically.
  const {data,error}=await req.db.rpc('studio_save_catalog',{p_id:id,p_kind:storedKind,p_content:content,p_version:req.body.version,p_actor:req.user.id});
  if(error?.code==='42501')throw fail(403,'Admin access is required.');
  if(error?.code==='P0001'||error?.code==='23505')throw fail(409,'This entry changed or its URL is already used. Reload before saving.');
  if(error)throw unavailable();await cacheFor(req).invalidate('catalog');res.json({data});
});
router.get('/admin/enquiries',async(req,res)=>{
  const page=Number(req.query.page||1);if(!Number.isInteger(page)||page<1||page>10000)throw fail(400,'Invalid page.');
  const {data,count,error}=await req.db.from('studio_enquiries').select('*',{count:'exact'}).order('created_at',{ascending:false}).order('id').range((page-1)*25,page*25-1);
  if(error)throw unavailable();res.json({data:{items:data,total:count,page,pageSize:25}});
});
router.patch('/admin/enquiries/:id',async(req,res)=>{
  if(!UUID.test(req.params.id)||!['new','contacted','in_progress','closed'].includes(req.body?.status)||!Number.isInteger(req.body.version)||req.body.version<0)throw fail(400,'Invalid enquiry update.');
  const {data,error}=await req.db.rpc('studio_update_enquiry',{p_id:req.params.id,p_actor:req.user.id,p_status:req.body.status,p_version:req.body.version});
  if(error?.code==='42501')throw fail(403,'Admin access is required.');
  if(error?.code==='P0001'||!error&&!data)throw fail(409,'This enquiry changed. Refresh before updating.');
  if(error)throw unavailable();await cacheFor(req).invalidate('enquiries');res.json({data});
});
router.get('/admin/customers',async(req,res)=>{
  const page=Number(req.query.page||1);if(!Number.isInteger(page)||page<1||page>10000)throw fail(400,'Invalid page.');
  const {data,error}=await req.db.rpc('studio_customers',{p_page:page});if(error)throw unavailable();res.json({data});
});
router.get('/admin/analytics',async(req,res)=>{
  const data=await cacheFor(req).remember({resource:'analytics',scope:`admin:${req.user.id}`,tags:['orders','enquiries','catalog'],ttl:60},async()=>{
    const {data,error}=await req.db.rpc('studio_analytics');if(error)throw unavailable();return data;
  });res.json({data});
});
router.get('/admin/dashboard',async(req,res)=>{
  const filters=overviewFilters(req.query);
  const data=await cacheFor(req).remember({resource:'dashboard',scope:`admin:${req.user.id}`,filters,tags:['orders','enquiries','catalog'],ttl:bounded(process.env.CACHE_DASHBOARD_TTL,30,10,60)},async()=>{
    const {data,error}=await req.db.rpc('studio_dashboard',{p_from:filters.from,p_to:filters.to,p_status:filters.status,p_type:filters.type});
    if(error)throw unavailable();return data;
  });res.json({data});
});
router.get('/admin/cache',(_req,res)=>res.json({data:cacheFor(_req).stats()}));
module.exports=router;
