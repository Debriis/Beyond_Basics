const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { authenticate, requireAdmin, fail } = require('../middleware/auth');
const { priceOrder, cleanCustomer, UUID, transitions } = require('../services/order');
const { verifyCaptcha } = require('../services/captcha');
const { PAGE_SIZE, orderFilters, applyFilters, orderSummary } = require('../services/admin-orders');
const { readCatalog } = require('../services/catalog-store');
const { cacheFor } = require('../services/cache');
const router = Router();
const fields = 'id,user_id,customer,items,estimate,status,bulk,created_at,updated_at,version,customer_note';
const databaseError = () => fail(503, 'Orders are temporarily unavailable. Please retry.');
router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(['/account', '/orders', '/admin'], authenticate);
router.get('/account', async (req, res) => {
  const { data, error } = await req.db.from('admin_users').select('user_id').eq('user_id', req.user.id).maybeSingle();
  if (error) throw databaseError();
  res.json({ data: { id: req.user.id, email: req.user.email, isAdmin: Boolean(data) } });
});
router.get('/orders', async (req, res) => {
  const { data, error } = await req.db.from('orders').select(fields).eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(100);
  if (error) throw databaseError();
  res.json({ data });
});
router.post('/orders', rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: 'draft-8', legacyHeaders: false }), async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!UUID.test(key || '')) throw fail(400, 'Please retry from checkout.');
  const { data: existing, error: lookupError } = await req.db.from('orders').select(fields).eq('user_id', req.user.id).eq('idempotency_key', key).maybeSingle();
  if (lookupError) throw databaseError();
  if (existing) return res.json({ data: existing });
  const customer = cleanCustomer(req.body?.customer);
  const priced = priceOrder(req.body?.items, await readCatalog(req, 'products'));
  if (typeof req.body.bulk !== 'boolean') throw fail(400, 'Please check the order type.');
  await (req.app.locals.verifyCaptcha || verifyCaptcha)(req.body.captchaToken, 'checkout');
  const { data, error } = await req.db.from('orders').insert({ user_id: req.user.id, idempotency_key: key, customer, ...priced, bulk: req.body.bulk }).select(fields).single();
  if (error?.code === '23505') {
    const { data: duplicate, error: duplicateError } = await req.db.from('orders').select(fields).eq('user_id', req.user.id).eq('idempotency_key', key).single();
    if (duplicateError) throw databaseError();
    return res.json({ data: duplicate });
  }
  if (error) throw databaseError();
  await cacheFor(req).invalidate('orders');
  res.status(201).json({ data });
});
router.use('/admin', requireAdmin);
router.get('/admin/summary', async (req, res) => {
  res.json({ data: await cacheFor(req).remember({resource:'order-summary',scope:`admin:${req.user.id}`,tags:['orders'],ttl:30},()=>orderSummary(req.db)) });
});
router.get('/admin/orders', async (req, res) => {
  const filters = orderFilters(req.query);
  const query = applyFilters(req.db.from('orders').select(fields, { count: 'exact' }).order('created_at', { ascending: false }).order('id', { ascending: false }), filters)
    .range((filters.page - 1) * PAGE_SIZE, filters.page * PAGE_SIZE - 1);
  const { data, count, error } = await query;
  if (error) throw databaseError();
  res.json({ data: { orders: data, total: count, page: filters.page, pageSize: PAGE_SIZE } });
});
router.get('/admin/orders/:id/history', async (req, res) => {
  if (!UUID.test(req.params.id)) throw fail(400, 'Invalid order reference.');
  const { data, error } = await req.db.from('order_events').select('id,from_status,to_status,note,created_at,actor_id').eq('order_id', req.params.id).order('created_at', { ascending: true });
  if (error) throw databaseError();
  res.json({ data });
});
router.patch('/admin/orders/:id', async (req, res) => {
  if (!UUID.test(req.params.id) || !Object.hasOwn(transitions, req.body?.status) || !Number.isInteger(req.body.version) || req.body.version < 0 || typeof req.body.note !== 'string' || req.body.note.length > 1000) throw fail(400, 'Check the order status and note.');
  const { data, error } = await req.db.rpc('admin_update_order', { p_order: req.params.id, p_actor: req.user.id, p_status: req.body.status, p_version: req.body.version, p_note: req.body.note.trim() });
  if (error?.code === 'P0001') throw fail(409, 'This order changed, or that transition is unavailable. Refresh and try again.');
  if (error?.code === '42501') throw fail(403, 'Admin access is required.');
  if (error) throw databaseError();
  await cacheFor(req).invalidate('orders');
  res.json({ data });
});
module.exports = router;
