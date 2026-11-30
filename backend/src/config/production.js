function productionConfiguration(env) {
  const serverKey = value => { if (!value) return false; if (value.startsWith('sb_secret_')) return true; try { return JSON.parse(Buffer.from(value.split('.')[1], 'base64url').toString('utf8')).role === 'service_role'; } catch { return false; } };
  const checks = [];
  const add = (name, ready, message) => checks.push({ name, ready: Boolean(ready), message });
  const secureURL = value => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; } };
  add('NODE_ENV', env.NODE_ENV === 'production', 'Use production for the hosted API.');
  add('SUPABASE_URL', secureURL(env.SUPABASE_URL), 'Set the HTTPS Supabase project URL.');
  add('SUPABASE_SERVICE_ROLE_KEY', serverKey(env.SUPABASE_SERVICE_ROLE_KEY), 'Set a private Supabase secret/service-role key in Render only.');
  add('FRONTEND_URL', env.FRONTEND_URL && env.FRONTEND_URL.split(',').every(value => secureURL(value.trim())), 'Allow the HTTPS Vercel/custom origins that serve this store.');
  add('TURNSTILE_SECRET_KEY', env.TURNSTILE_SECRET_KEY && !/^[123]x0{10}/.test(env.TURNSTILE_SECRET_KEY), 'Use a real Cloudflare Turnstile secret, not a test key.');
  add('TURNSTILE_HOSTNAMES', env.TURNSTILE_HOSTNAMES && env.TURNSTILE_HOSTNAMES.split(',').every(value => /^[a-z0-9.-]+$/i.test(value.trim()) && !['localhost', '127.0.0.1'].includes(value.trim())), 'Set the production store hostnames without https:// or paths.');
  add('TRUST_PROXY', env.TRUST_PROXY === '1', 'Use 1 behind the Render reverse proxy.');
  add('WHATSAPP_NUMBER', /^\d{10,15}$/.test(env.WHATSAPP_NUMBER || ''), 'Set the confirmed WhatsApp number with country code.');
  return checks;
}
module.exports = { productionConfiguration };
