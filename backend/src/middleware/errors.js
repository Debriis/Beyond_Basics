exports.notFound = (_req, res) => res.status(404).json({ error: { message: 'Endpoint not found' } });
exports.errorHandler = (error, _req, res, _next) => {
  console.error(error.message);
  res.status(error.status || 500).json({ error: { message: error.status === 400 ? 'Invalid request body' : 'Something went wrong' } });
};
