const { Router } = require('express');
const { authenticate, requireAdmin, fail } = require('../middleware/auth');
const { cacheFor } = require('../services/cache');
const { overviewFilters } = require('../services/dashboard');
const { UUID } = require('../services/order');
const { readCatalog } = require('../services/catalog-store');
const { cleanCost, cleanOrderFinancials, unitEconomics, safeNumbers, monthlyComparisons } = require('../services/finance');
const router = Router();
const unavailable = () => fail(503,'Financial records are temporarily unavailable. Please retry.');
const id = value => typeof value === 'string' && /^[a-z0-9-]{1,80}$/.test(value);
function rpcError(error) {
  if (!error) return;
  if (error.code==='42501') throw fail(403,'Admin access is required.');
  if (error.code==='P0001'||error.code==='23505') throw fail(409,'This financial record changed. Reload it before saving.');
  if (error.code?.startsWith('22')||error.code==='23514') throw fail(400,'Check the financial amounts, configuration and update reason.');
  throw unavailable();
}
const remembered = (req,resource,filters,load) => cacheFor(req).remember({resource,scope:`admin:${req.user.id}`,filters,tags:['finance','orders','catalog'],ttl:60},load);
async function monthly(req,product=null) {
  const {from,to}=overviewFilters(req.query);
  const {data,error}=await req.db.rpc('studio_monthly_finance',{p_from:from,p_to:to,p_product:product});rpcError(error);return safeNumbers(monthlyComparisons(data));
}
router.use('/admin/finance',authenticate,requireAdmin,(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.get('/admin/finance/monthly',async(req,res)=>{
  const filters=overviewFilters(req.query);
  res.json({data:await remembered(req,'finance-monthly',filters,()=>monthly(req))});
});
router.get('/admin/finance/products/:id',async(req,res)=>{
  if(!id(req.params.id))throw fail(400,'Invalid product.');
  const filters=overviewFilters(req.query);
  const data=await remembered(req,'finance-product',{product:req.params.id,...filters},async()=>{
    const [products,costs,history]=await Promise.all([readCatalog(req,'products'),req.db.from('studio_product_costs').select('*').eq('product_id',req.params.id),monthly(req,req.params.id)]);
    if(costs.error)throw unavailable();
    const product=products.find(p=>p.id===req.params.id);if(!product)throw fail(404,'Product not found.');
    return {id:product.id,name:product.name,variants:product.variants.map(variant=>{
      const cost=costs.data.find(c=>c.variant_id===variant.id)||null,sellingPrice=variant.price===null?null:Math.round(variant.price*100);
      return {id:variant.id,name:variant.name,sellingPrice,cost,economics:unitEconomics(cost,sellingPrice)};
    }),history};
  });res.json({data:safeNumbers(data)});
});
router.put('/admin/finance/products/:id/:variant',async(req,res)=>{
  if(!id(req.params.id)||!id(req.params.variant))throw fail(400,'Invalid product configuration.');
  const {version,reason,...values}=cleanCost(req.body);
  const {data,error}=await req.db.rpc('studio_save_product_cost',{p_product:req.params.id,p_variant:req.params.variant,p_values:values,p_version:version,p_actor:req.user.id,p_reason:reason});rpcError(error);
  await cacheFor(req).invalidate('finance');res.json({data:safeNumbers(data)});
});
router.get('/admin/finance/orders/:id',async(req,res)=>{
  if(!UUID.test(req.params.id))throw fail(400,'Invalid order reference.');
  const data=await remembered(req,'finance-order',{order:req.params.id},async()=>{
    const {data,error}=await req.db.rpc('studio_order_profitability',{p_order:req.params.id});rpcError(error);if(!data)throw fail(404,'Financial record not found.');return safeNumbers(data);
  });res.json({data});
});
router.put('/admin/finance/orders/:id',async(req,res)=>{
  if(!UUID.test(req.params.id))throw fail(400,'Invalid order reference.');
  // Read directly for validation. A locked database transaction enforces revision and identity again.
  const {data:current,error:readError}=await req.db.from('studio_order_financials').select('document').eq('order_id',req.params.id).maybeSingle();
  if(readError)throw unavailable();if(!current)throw fail(404,'Financial record not found.');
  const {document,version,reason}=cleanOrderFinancials(req.body,current.document);
  const {data,error}=await req.db.rpc('studio_save_order_finance',{p_order:req.params.id,p_document:document,p_version:version,p_actor:req.user.id,p_reason:reason});rpcError(error);
  await cacheFor(req).invalidate('finance');res.json({data:safeNumbers(data)});
});
module.exports = router;
