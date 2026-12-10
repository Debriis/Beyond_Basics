const router = require('express').Router();
const controller = require('../controllers/catalog');
router.get('/catalog', controller.bundle);
router.get('/health', (_req, res) => res.json({ data: { status: 'ok', service: 'Beyond Basic API', features: ['catalog', 'accounts', 'orders', 'admin'] } }));
router.get('/ready', async (req,res)=>{
  try {
    const db=req.app.locals.db||require('../config/supabase').getSupabase();
    const {error}=await db.from('studio_catalog').select('id').limit(1);
    if(error)throw new Error('Not ready');
    res.set('Cache-Control','no-store').json({data:{status:'ready'}});
  }catch{res.status(503).json({error:{message:'The database connection is not ready.'}});}
});
for (const key of ['profile', 'products', 'categories', 'projects', 'socials', 'faqs', 'services', 'branding']) router.get(`/${key}`, controller.list(key));
for (const key of ['products', 'projects']) router.get(`/${key}/:id`, controller.detail(key));
module.exports = router;
