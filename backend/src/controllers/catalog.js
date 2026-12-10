const { readCatalog, readCatalogBundle } = require('../services/catalog-store');
const { cacheFor, bounded } = require('../services/cache');
const cached = (req, resource, load) => cacheFor(req).remember({ resource, tags: ['catalog'], ttl: bounded(process.env.CACHE_CATALOG_TTL, 120, 10, 300) }, load);
exports.bundle = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const data = await cached(req, 'catalog-bundle', () => readCatalogBundle(req));
  res.json({ data: { ...data, profile: { ...data.profile, whatsapp: process.env.WHATSAPP_NUMBER || data.profile.whatsapp || null } } });
};
exports.list = key => async (req, res) => {
  res.set('Cache-Control', 'no-store');
  let data = await cached(req, `catalog-${key}`, async () => key === 'categories' ? [...new Set((await readCatalog(req, 'products')).map(product => product.category))] : readCatalog(req, key));
  if (key === 'profile') data = { ...data, whatsapp: process.env.WHATSAPP_NUMBER || data.whatsapp || null };
  res.json({ data });
};
exports.detail = key => async (req, res) => {
  if (!/^[a-z0-9-]{1,80}$/.test(req.params.id)) return res.status(400).json({ error: { message: 'Invalid resource ID' } });
  const item = (await cached(req, `catalog-${key}`, () => readCatalog(req, key))).find(item => item.id === req.params.id || item.slug === req.params.id);
  if (!item) return res.status(404).json({ error: { message: 'Resource not found' } });
  res.json({ data: item });
};
