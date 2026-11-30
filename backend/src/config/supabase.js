const { createClient } = require('@supabase/supabase-js');
let client;
function getSupabase() {
  if (client) return client;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    const error = new Error('Ordering is not configured yet. Please contact Beyond Basic.');
    error.status = 503; throw error;
  }
  client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
module.exports = { getSupabase };
