# Account and admin verification

Implemented routes: `/login` (sign-in, sign-up, password recovery/update), protected `/cart` and `/checkout`, customer `/account`, and role-protected `/admin`. The login gate preserves intended products through authentication, with carts isolated by account. Checkout saves the server-priced request before offering optional WhatsApp discussion.

## Configuration status

The Supabase project is created and the orders migration was applied. Earlier live queries confirmed RLS on orders, order_events and admin_users. Email confirmation is enabled with a 12-character minimum password. The owner reports a fresh private key is saved in Render; its live connectivity has not yet been verified. CAPTCHA, production SMTP and first confirmed admin membership remain outstanding. Private credentials are never stored in this document.

The currently deployed backend still returns 404 for `/api/account` and does not allow the Vercel origin through CORS. This release includes the missing routes and a restricted production-origin fix. It must be deployed before live account/order verification. Missing configuration does not bypass authentication or CAPTCHA.

## Checks performed on this release

- Frontend lint, TypeScript and build pass. All 14 production frontend tests pass, including exact pricing, unknown-price handling, WhatsApp encoding, cart options, API URL normalization and private-key build protection.
- All 20 backend tests pass, including catalog contracts, authentication, revoked-admin denial, server pricing, CAPTCHA, idempotent retries, filtered pagination, exact summary counts and production configuration/CORS checks.
- The SQL migration executes against ephemeral PGlite Postgres. Actual row policies deny cross-customer reads, anonymous reads, client writes, self-promotion and direct status-RPC execution. Admin updates enforce valid transitions, expected versions and transactional audit events.
- Both production dependency audits report zero known advisories at the time of verification.
- The development-only `qa/workspace-preview.html` uses synthetic orders and a mock Axios adapter. Desktop/mobile visual checks verified dashboard composition and customer progress. At 390px, the list/detail flow has no horizontal overflow and Back restores focus to the selected order.
- Browser interaction checks verified the full new → accepted → in production → ready → completed flow, customer-facing notes and history, search, page 2 of the 31-order fixture, forbidden-admin view, connection failure/retry and stale-update conflict recovery. No cloud order or customer message was submitted.
- No browser console errors were observed during the fixture checks. The fixture is not a production route or Vite production entry. Production output excludes the fixture and archived portrait assets.

The existing lazy Three bundle size warning remains for the separate NFC exhibition. These local checks do not prove production email delivery, live CAPTCHA, first-admin membership or physical-device performance. Follow `docs/PRODUCTION_RELEASE.md` for the required live smoke test after cloud setup and deployment.
