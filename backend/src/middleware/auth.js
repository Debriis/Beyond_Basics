const { getSupabase } = require('../config/supabase');
const fail = (status, message) => Object.assign(new Error(message), { status });
async function authenticate(req, _res, next) {
  try {
    if (req.user && req.db) return next(); // Same request traversing another router; never reused between requests.
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || token.length > 8192) throw fail(401, 'Please sign in to continue.');
    const db = req.app.locals.db || getSupabase();
    const { data, error } = await db.auth.getUser(token);
    if (error) {
      // Classify connection failures without returning or logging upstream credentials/details.
      if (/api[ _-]?key/i.test(error.message || '')) throw fail(503, 'The server Supabase connection needs attention. Please contact the studio.');
      if (error.status >= 500 || error.name === 'AuthRetryableFetchError') throw fail(503, 'The account service is temporarily unreachable. Please retry.');
      throw fail(401, 'Your session could not be verified. Please sign out and sign in again.');
    }
    if (!data?.user) throw fail(401, 'Please sign in to continue.');
    if (!data.user.email_confirmed_at) throw fail(401, 'Please confirm your email address before continuing.');
    req.user = data.user; req.db = db;
    next();
  } catch (error) { next(error); }
}
async function requireAdmin(req, _res, next) {
  try {
    if (req.adminAuthorized) return next();
    const { data, error } = await req.db.from('admin_users').select('user_id').eq('user_id', req.user.id).maybeSingle();
    if (error) throw fail(503, 'Admin access could not be checked. Please retry.');
    if (!data) throw fail(403, 'Admin access is required.');
    req.adminAuthorized = true;
    next();
  } catch (error) { next(error); }
}
module.exports = { authenticate, requireAdmin, fail };
