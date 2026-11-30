function frontendOrigins(env = process.env) {
  const fallback = env.NODE_ENV === 'production'
    ? 'https://client-1-mridul.vercel.app'
    : 'http://localhost:5173,http://127.0.0.1:5173';
  return [...new Set((env.FRONTEND_URL || fallback).split(',').flatMap(value => {
    try {
      const url = new URL(value.trim());
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || env.NODE_ENV === 'production' && url.protocol !== 'https:') return [];
      return [url.origin];
    } catch { return []; }
  }))];
}
module.exports = { frontendOrigins };
