const { fail } = require('../middleware/auth');
async function verifyCaptcha(token, action) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const hosts = (process.env.TURNSTILE_HOSTNAMES || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!secret || (process.env.NODE_ENV === 'production' && (!hosts.length || /^[123]x0{10}/.test(secret)))) throw fail(503, 'Security verification is not configured. Please contact Beyond Basic.');
  if (typeof token !== 'string' || !token || token.length > 2048) throw fail(400, 'Complete the security verification and try again.');
  let result;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token }), signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error();
    result = await response.json();
  } catch { throw fail(503, 'Security verification is unavailable. Please retry.'); }
  if (!result.success || result.action !== action || (hosts.length && !hosts.includes(String(result.hostname || '').toLowerCase()))) throw fail(400, 'Security verification expired or failed. Please try again.');
}
module.exports = { verifyCaptcha };
