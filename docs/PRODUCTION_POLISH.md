# Production polish implementation checklist

This is an incremental upgrade of the existing application. Supabase remains authoritative for orders, prices and permissions. Redis is optional; no payment ledger, expenses, purchases, stock quantities or warehouse model exists, so those metrics will not be invented.

- [x] Inspect architecture, schema, routes, authentication, deployment and design instructions.
- [x] Use Impeccable with the user's approval (Taste is not installed).
- [x] Add bounded Redis cache-aside, scoped keys, invalidation and monitoring.
- [x] Add database-backed filtered overview and transactional enquiry auditing.
- [x] Consolidate public catalog reads and remove redundant permission checks.
- [x] Add shared frontend query caching, cancellation and identity isolation.
- [x] Refine the admin overview, filters, navigation and responsive layouts.
- [x] Add reusable loading, refreshing, empty and error states across data screens.
- [x] Verify critical workflows, cache correctness, RLS and database calculations.
- [x] Run lint, tests, type checking, builds and dependency audit.
- [x] Inspect rendered desktop, tablet, mobile and both themes.
- [x] Document Render Redis setup, migrations, release order and rollback.

Production configuration and external services must be verified separately from local checks. Existing edited catalogue prices and unrelated portrait experiments are preserved.

## Verified release evidence

- Backend: 38 tests passed with a real disposable Redis service; Postgres/PGlite tested RLS, date boundaries, order estimates and transactional audit/version checks.
- Frontend: 31 tests passed; lint, TypeScript and the guarded production build passed with configured public values.
- Dependency audit found no known vulnerabilities after frontend patching and replacing the development watcher with Node watch.
- Impeccable changed-file detector: no findings. Desktop, tablet and mobile captures inspected; light/dark themes and dashboard filter/sidebar interactions verified.
- Additive migration applied successfully to Supabase; no catalogue prices changed.
- Backend commit 7ff7bcc is live on Render; /api/health, /api/ready and /api/catalog returned 200.

Remaining operational limits: external signup/reset email delivery and database restore drills need separate controlled verification; the lazy Three.js chunk remains large; no payment/expense/inventory ledger or image upload is configured.

Final production verification: free Render Key Value is available, its internal connection was saved privately, and live admin cache monitoring confirmed Redis connected. Live requests use the actual Supabase records. GitHub frontend and backend checks passed after fixing the pre-existing workflow YAML scalar. Docker build/liveness/SIGTERM checks passed. See PRODUCTION_VERIFICATION.md for the full report and remaining limits.
