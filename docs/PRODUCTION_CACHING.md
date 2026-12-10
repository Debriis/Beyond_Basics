# Production caching and release

## Data boundaries

Supabase is authoritative. Prices and product/service availability are read directly when creating an order or enquiry. Every protected API request verifies the current Supabase session; every admin request checks current membership. Permissions are never cached. There is no payments, purchases, expenses, refunds, warehouse or stock ledger, so the overview reports requests and estimates rather than revenue or profit.

## Redis on Render

1. Create **New → Key Value** in Render, named `beyond-basic-cache`, in the **same region** as `beyond-basic-backend`. Choose a suitable plan explicitly; a paid upgrade is not required by this code. Render's current Key Value service is Redis-compatible Valkey.
2. Use `allkeys-lru` for this disposable cache. Do not expose it to the public internet. Copy the **internal** connection URL directly into the backend service's `REDIS_URL` environment variable. Keep it out of Git, frontend variables, screenshots and chat.
3. Keep `CACHE_NAMESPACE=beyond-basic:production:v1`. Use a separate namespace/instance for previews or other Supabase projects. Optional `CACHE_CATALOG_TTL=120` (10–300 seconds), `CACHE_DASHBOARD_TTL=30` (10–60 seconds).
4. Rebuild/redeploy the backend. An authenticated administrator can inspect `GET /api/admin/cache` for configuration, connectivity, hits, misses, bypasses, errors, coalesced loads and invalidations. Counters are per process and reset on restart. The endpoint never returns the URL or credentials.

Public catalog responses cache for 120 seconds; user-scoped admin overview and order counts for 30 seconds; legacy analytics for 60 seconds. Browser responses remain `no-store`; TanStack Query owns the memory cache. Keys include the application/environment/schema namespace, resource, permission scope, user and normalized filters. Keys contain hashed parameters rather than contact information.

Successful catalog/order/enquiry writes change shared generation tags. Slow in-flight reads cannot repopulate the new generation. Old keys expire normally; no `KEYS` or `FLUSHALL` is used. Same-process requests coalesce. A short Redis lock coordinates workers, with a bounded wait and database fallback. Connection setup is bounded to 800 ms, commands to 200 ms, offline queuing is disabled, and failed connections cool down for 5 seconds.

Redis errors never turn successful database transactions into failed orders. An invalidation failure bypasses reads on that worker for the maximum supported cache lifetime (15 minutes). Another worker can retain data until its TTL if invalidation failed during an outage; checkout and permissions remain uncached. Direct edits in Supabase are visible after the relevant TTL. Cache data is not a backup.

References: [Render Key Value](https://render.com/docs/key-value), [node-redis connections](https://redis.io/docs/latest/develop/clients/nodejs/connect/).

## Frontend

TanStack Query caches only in memory. The public catalog uses one `/api/catalog` request, a 30-second stale time and 10-minute garbage collection. Private requests use user/role/resource/filter keys, 15-second stale time and 2-minute garbage collection. Overview refreshes every minute while visible. Requests share work, carry AbortSignals, retain previous data during page/filter refreshes within the same identity, and retry network/server failures at most once. Mutations never retry automatically or optimistically change prices/statuses.

Successful API mutations invalidate affected queries. Logout/account changes cancel and remove private queries. Permission failures remove private responses and trigger a fresh role check. Authentication/authorization is never inferred from cached dashboard data. No contact/order data is persisted in localStorage. Existing Supabase session persistence and product-only cart storage are unchanged.

## Release order

1. Back up the Supabase database using the project's supported backup/export procedure and confirm the restore procedure. Review the additive migration `supabase/migrations/202612100001_production_overview.sql`; apply it **once** in the existing project after earlier migrations. It adds indexes, service-only aggregate functions and a revision-checked enquiry audit transaction. It does not change prices or delete records.
2. Run backend tests with `TEST_REDIS_URL` pointing to a disposable Redis instance. Run frontend tests, lint and build. CI starts an isolated Redis service automatically.
3. Deploy the backend on Render (`backend`, `npm ci`, `npm start`, health `/api/health`). Check `/api/ready` for an actual database connection and verify admin overview/catalog/order APIs. Keep the existing server-only Supabase and CAPTCHA configuration. Set `TRUST_PROXY=1` behind Render.
4. Deploy frontend on Vercel (`frontend`, `npm run build:production`, output `dist`). Existing `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_TURNSTILE_SITE_KEY` remain required. No Redis URL or server key belongs here.
5. Verify Google/email login, admin denial for a customer, variant pricing, one ₹120 shipping charge, CAPTCHA, order idempotency, status updates/history, enquiry submission/status, both themes and mobile layouts. Verify external signup/reset email delivery with a controlled account; SMTP setup alone is not proof of delivery.

The repository was renamed to `Debriis/Beyond_Basics`; the local remote follows it. A GitHub rename does not itself change the Vercel hostname, Supabase redirects or CORS allowlist. Retain the current website domain unless separately changing it. Confirm the Vercel and Render Git integrations still point to the renamed repository.

## Local checks

Node 22+ (CI and optional Docker image use 24). Development watch uses Node's built-in `--watch`.

```powershell
docker compose --profile cache up -d cache
# Set backend REDIS_URL=redis://127.0.0.1:6379 locally, never a production URL.
cd backend
$env:TEST_REDIS_URL='redis://127.0.0.1:6379'
npm test
cd ../frontend
npm test
npm run lint
npm run build
```

Development-only `qa/*.html` previews use explicitly labelled fixtures and are excluded from production builds. Tests never submit real customer orders.

## Recovery and operational limits

For Redis trouble, remove `REDIS_URL` and restart Render; Supabase-backed reads continue. For application regression, roll Render and Vercel back to the last verified commits; the additive migration can remain. Do not drop the audit table, replay seed files over edited content or delete orders to roll back. Supabase owns database backups; verify the configured retention/recovery features for the actual plan. Restore into a separate project first and validate counts, permissions and order histories before a production cutover.

Structured logs contain request IDs, route patterns, status and duration, without bodies/tokens/contact data. Order/catalog/enquiry changes are audited transactionally in Supabase. Health is liveness; readiness queries the database. SIGTERM/SIGINT stop new requests and close Redis with a 10-second shutdown bound. Existing rate limits are per backend process; horizontally scaling requires a shared rate-limit store or edge enforcement. Free Render services can still cold-start; caching does not eliminate that infrastructure delay.

Three.js remains lazy-loaded on the interactive NFC route; the WebGL chunk is still large. Tables use server-side pages of 25, making virtualization unnecessary at the current size. Public catalog data is intentionally loaded as one bundle for the current small collection. Image upload, payments/receipts, inventory quantities and accounting remain outside the existing data model.
