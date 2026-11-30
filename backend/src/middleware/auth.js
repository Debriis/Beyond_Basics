const { getSupabase } = require('../config/supabase');
const fail = (status, message) => Object.assign(new Error(message), { status });
async function authenticate(req, _res, next) {
  try {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || token.length > 8192) throw fail(401, 'Please sign in to continue.');
    const db = req.app.locals.db || getSupabase();
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user || !data.user.email_confirmed_at) throw fail(401, 'Please sign in with a verified email address.');
    req.user = data.user; req.db = db;
    next();
  } catch (error) { next(error); }
}
async function requireAdmin(req, _res, next) {
  try {
    const { data, error } = await req.db.from('admin_users').select('user_id').eq('user_id', req.user.id).maybeSingle();
    if (error) throw fail(503, 'Admin access could not be checked. Please retry.');
    if (!data) throw fail(403, 'Admin access is required.');
    next();
  } catch (error) { next(error); }
}
module.exports = { authenticate, requireAdmin, fail };
