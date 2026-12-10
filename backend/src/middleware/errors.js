exports.notFound = (_req, res) => res.status(404).json({ error: { message: 'Endpoint not found' } });
exports.errorHandler = (error, req, res, _next) => {
  if (!error.status) require('../services/log').log('error','request_failed',{requestId:req.requestId,name:error.name});
  const status = Number.isInteger(error.status) && error.status>=400 && error.status<=599 ? error.status : 500;
  res.status(status).json({ error: { message: error.type === 'entity.parse.failed' ? 'Invalid request body' : status===413 ? 'The request is too large.' : error.status ? error.message : 'Something went wrong', requestId:req.requestId } });
};
