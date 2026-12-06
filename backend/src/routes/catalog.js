const router = require('express').Router();
const controller = require('../controllers/catalog');
router.get('/health', (_req, res) => res.json({ data: { status: 'ok', service: 'Beyond Basic API', features: ['catalog', 'accounts', 'orders', 'admin'] } }));
for (const key of ['profile', 'products', 'categories', 'projects', 'socials', 'faqs', 'services', 'branding']) router.get(`/${key}`, controller.list(key));
for (const key of ['products', 'projects']) router.get(`/${key}/:id`, controller.detail(key));
module.exports = router;
