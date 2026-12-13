# Public catalogue delivery on Vercel

## Behavior

The storefront no longer needs to wait for Render to wake up before it can show products, services and public studio content.

1. `build:production` fetches the real current `/api/catalog` response and writes a validated, public-only `catalog-snapshot.json` into the Vite static output. No seed prices are substituted. If the origin cannot supply a valid catalogue within 90 seconds, the deployment fails and the previous working deployment remains available.
2. On an initial public page visit, the browser loads this static snapshot independently of the live request. Current live data takes precedence as soon as it is available. A failed refresh does not erase the displayed catalogue.
3. `/api/catalog` is a single public Vercel Function. Its successful JSON responses are cached at Vercel's CDN for 60 seconds, with a 300-second stale-while-revalidate period and a stale-if-error window of 24 hours. Browser copies must revalidate. Upstream failure responses are not cached as successful catalogue data.
4. The function requests only the configured Render catalogue URL. It does not forward browser Authorization, cookies, query parameters or upstream headers. An explicit field allowlist excludes costs, orders, customers and private records.
5. A successful admin catalogue update makes that admin browser read directly from Render for six minutes, bypassing a stale edge response. Other visitors receive bounded CDN revalidation. The existing server validates all purchase prices and availability; browsing cache values are never authoritative at checkout.

The generated snapshot is a last-deployment copy and can be older during a prolonged upstream outage. Live refresh replaces it when the API recovers. Admin screens never load the public snapshot. Login, checkout, customer records, enquiries, mutations and financial endpoints retain their existing direct authenticated backend paths and permission checks.

## Configuration

No paid Render instance, new account, database migration, new package or private Vercel credential is required. The function and snapshot script reuse the existing public `VITE_API_URL`. Vercel's existing Hobby function and delivery quotas still apply. This does not make Render always-on or prevent Supabase inactivity pausing.

`frontend/vercel.json` excludes API paths from the SPA rewrite and gives the one catalogue function a 75-second maximum duration. Its upstream fetch is bounded at 65 seconds. Vite development keeps using the local API proxy; the static fallback is enabled only in production builds.

## Verification

- Frontend tests include public-field filtering, preservation of edited prices and null quote prices, rejection of invalid documents, no session/header forwarding, noncacheable errors/private paths/writes, bounded upstream waits, HEAD behavior and admin cache bypass.
- Lint and the production environment guard, TypeScript and Vite build passed locally.
- The production build was served locally with `/api/catalog` deliberately delayed 30 seconds and then returning 503. All four real products rendered before that request completed. Configuration selection changed the glossy card from ₹349 to ₹399, and services navigation remained functional.
- The generated deployment snapshot contains real current admin-edited catalogue records, not test fixtures, and is ignored by Git. Tests use separate seed fixtures only.

Deployment verification must check `/catalog-snapshot.json` and `/api/catalog` return JSON, then verify repeated `/api/catalog` requests produce a Vercel CDN HIT and the storefront remains functional.

References: [Vercel cache headers](https://vercel.com/docs/caching/cache-control-headers), [CDN caching](https://vercel.com/docs/caching/cdn-cache), [function signature](https://vercel.com/docs/functions/functions-api-reference).
