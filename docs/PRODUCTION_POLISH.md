# Production polish implementation checklist

This is an incremental upgrade of the existing application. Supabase remains authoritative for orders, prices and permissions. Redis is optional; no payment ledger, expenses, purchases, stock quantities or warehouse model exists, so those metrics will not be invented.

- [x] Inspect architecture, schema, routes, authentication, deployment and design instructions.
- [x] Use Impeccable with the user's approval (Taste is not installed).
- [ ] Add bounded Redis cache-aside, scoped keys, invalidation and monitoring.
- [ ] Add database-backed filtered overview and transactional enquiry auditing.
- [ ] Consolidate public catalog reads and remove redundant permission checks.
- [ ] Add shared frontend query caching, cancellation and identity isolation.
- [ ] Refine the admin overview, filters, navigation and responsive layouts.
- [ ] Add reusable loading, refreshing, empty and error states across data screens.
- [ ] Verify critical workflows, cache correctness, RLS and database calculations.
- [ ] Run lint, tests, type checking, builds and dependency audit.
- [ ] Inspect rendered desktop, tablet, mobile and both themes.
- [ ] Document Render Redis setup, migrations, release order and rollback.

Production configuration and external services must be verified separately from local checks. Existing edited catalogue prices and unrelated portrait experiments are preserved.
