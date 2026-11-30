export function apiBase(value = '') {
  const base = value.trim().replace(/\/+$/, '') || '/api'
  try {
    const url = new URL(base)
    if (['https:', 'http:'].includes(url.protocol) && url.pathname === '/' && !url.search && !url.hash) return `${base}/api`
  } catch { /* Same-origin /api is valid for the Vite proxy. */ }
  return base
}
