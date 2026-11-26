const data = Object.fromEntries(['profile', 'products', 'categories', 'projects', 'socials', 'faqs'].map(key => [key, require(`../data/${key}.json`)]));
exports.list = key => (_req, res) => res.json({ data: key === 'profile' ? { ...data.profile, whatsapp: process.env.WHATSAPP_NUMBER || data.profile.whatsapp || null } : data[key] });
exports.detail = key => (req, res) => {
  if (!/^[a-z0-9-]{1,80}$/.test(req.params.id)) return res.status(400).json({ error: { message: 'Invalid resource ID' } });
  const item = data[key].find(item => item.id === req.params.id || item.slug === req.params.id);
  if (!item) return res.status(404).json({ error: { message: 'Resource not found' } });
  res.json({ data: item });
};
