const { readCatalog } = require('../services/catalog-store');
exports.list = key => async (req, res) => {
  res.set('Cache-Control', 'no-store');
  let data = key === 'categories' ? [...new Set((await readCatalog(req, 'products')).map(product => product.category))] : await readCatalog(req, key);
  if (key === 'profile') data = { ...data, whatsapp: process.env.WHATSAPP_NUMBER || data.whatsapp || null };
  res.json({ data });
};
exports.detail = key => async (req, res) => {
  if (!/^[a-z0-9-]{1,80}$/.test(req.params.id)) return res.status(400).json({ error: { message: 'Invalid resource ID' } });
  const item = (await readCatalog(req, key)).find(item => item.id === req.params.id || item.slug === req.params.id);
  if (!item) return res.status(404).json({ error: { message: 'Resource not found' } });
  res.json({ data: item });
};
