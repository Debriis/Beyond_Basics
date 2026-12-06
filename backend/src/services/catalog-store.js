const { getSupabase } = require('../config/supabase');
const { fail } = require('../middleware/auth');
const seed = Object.fromEntries(['products', 'services', 'branding', 'profile', 'projects', 'socials', 'faqs'].map(key => [key, require(`../data/${key}.json`)]));
function catalogDatabase(req) {
  // Explicit dependency injection supports isolated tests; production always uses Supabase.
  if (req.app.locals.catalogDb) return req.app.locals.catalogDb;
  return process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? getSupabase() : null;
}
async function readCatalog(req, kind) {
  const db = catalogDatabase(req);
  if (!db) {
    if (process.env.NODE_ENV === 'production') throw fail(503, 'The studio catalog is temporarily unavailable.');
    return structuredClone(seed[kind]);
  }
  const { data, error } = await db.from('studio_catalog').select('id,kind,content,version,updated_at').eq('kind', kind).order('position').order('id');
  if (error) throw fail(503, 'The studio catalog could not be loaded. Please retry.');
  if (['branding', 'profile', 'projects', 'socials', 'faqs'].includes(kind)) {
    if (!data.length) throw fail(503, 'Studio content is unavailable. Please contact the studio.');
    return data[0].content;
  }
  return data.map(row => ({ ...row.content, id: row.id, version: row.version }));
}
module.exports = { seed, catalogDatabase, readCatalog };
