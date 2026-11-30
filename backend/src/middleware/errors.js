exports.notFound = (_req, res) => res.status(404).json({ error: { message: 'Endpoint not found' } });
exports.errorHandler = (error, _req, res, _next) => {
  if (!error.status) console.error('Unhandled API error:', error.name);
  const status = error.status || 500;
  res.status(status).json({ error: { message: error.type === 'entity.parse.failed' ? 'Invalid request body' : error.status ? error.message : 'Something went wrong' } });
};
