# Beyond Basic studio upgrade

## Implemented source

The existing React/Vite/Express stack, original NFC hero, global themes, Google/email authentication, customer accounts, saved order history and WhatsApp handoff are retained. The homepage introduces the Brand Alchemist philosophy. Six service categories list the requested offerings, including authentic camera-shot advertising. Project enquiries are CAPTCHA-verified and persisted; their success screen appears only after a successful API response.

The catalog is authoritative in Supabase in production. Local JSON contains reviewed seed content for development and the migration generator; a production database outage returns an error rather than silently serving stale fixture prices. Admin edits are version checked, validated server-side and audited. Admin changes appear on the storefront after reload.

## Routes

| Route | Purpose |
| --- | --- |
| `/admin/login` | Dedicated studio sign-in |
| `/admin/dashboard` | Actual order/customer/enquiry totals, 30-day request activity, estimated known order value |
| `/admin/orders` | Existing order desk, status transitions, customer notes and audit history |
| `/admin/products` | Add products, edit variants/prices, image URLs, descriptions and availability |
| `/admin/services` | Add/edit service categories and offerings, show/hide enquiry availability |
| `/admin/customers` | Paginated customers with orders, latest submitted contact details and related-order links |
| `/admin/enquiries` | Paginated project enquiries and new/contacted/in progress/closed status management |
| `/admin/content` | Editable tagline, philosophy, studio description/profile, FAQs, social links and projects |
| `/project?service=web-digital` | Public project enquiry form; optional service preselection |
| `/products` | Existing expandable product catalog, now with configuration selection and add-to-cart |

`/admin` redirects to `/admin/dashboard`. Admin navigation/footer are independent from the public storefront. Admin membership is checked through the existing `admin_users` table, never customer-editable metadata. No new password or account is created. The previously granted owner signs in using their existing account/Google login.

## Main modified files

| Area | Files |
| --- | --- |
| Routing and access | `frontend/src/App.tsx`, `pages/LoginPage.tsx`, `components/auth/RequireAuth.tsx`, `components/layout/Navbar.tsx` |
| Separate admin UI | `frontend/src/pages/admin/{AdminLayout,DashboardPage,CatalogManager,PeopleManager}.tsx`, `pages/admin/admin.css`, existing `pages/AdminPage.tsx` |
| Brand and enquiries | `frontend/src/pages/{HomePage,InformationPages,ProjectPage,PrivacyPage}.tsx`, `sections/{Hero,StudioServices}.tsx`, `studio.css`, `index.html`; obsolete `sections/Services.tsx` removed |
| Products and order estimates | `frontend/src/pages/{ProductsPage,OrderPages,NFCShowcasePage}.tsx`, `components/products/CatalogCard.tsx`, `components/nfc/{OrderSelection,ProductPicker,data}.tsx` (data is `.ts`), `sections/Customization.tsx`, `utils/{order,savedOrder,inquiry}.ts`, `components/orders/OrderDetails.tsx` |
| Data and motion | `frontend/src/services/api.ts`, `types/{index,orders}.ts`, `hooks/usePageMotion.ts`, `main.tsx` |
| Backend | `backend/src/{app.js,controllers/catalog.js,routes/catalog.js,routes/orders.js,routes/studio.js,services/catalog-store.js,services/studio-validation.js,services/order.js}` |
| Content and schema | `backend/src/data/{products,services,branding,faqs}.json`, `backend/scripts/build-studio-seed.js`, both new SQL migrations |
| Checks | Backend API/order/database/studio tests, frontend exhibition/inquiry/order tests, development-only studio preview |

## Database rollout — required before the new backend

Back up the existing database through the project's normal operational process. Apply these SQL files once, in order, to the existing project (the earlier orders migration must already be installed):

1. `supabase/migrations/202612070001_studio.sql`
2. `supabase/migrations/202612070002_studio_seed.sql`

The first migration creates `studio_catalog`, `studio_catalog_events`, `studio_enquiries` and the `studio_save_catalog`, `studio_customers`, `studio_analytics` functions. RLS permits public reads of public catalog content; customer sessions cannot read enquiries/audits. All browser writes are denied, including admin browser sessions. Server-only functions are revoked from public/anon/authenticated roles. Express authenticates and authorizes management calls; the catalog write RPC additionally rechecks membership and performs revision/audit updates atomically.

The second migration seeds the four real products, six requested service categories and existing reviewed website content. It never overwrites existing admin edits. Regenerate it before initial rollout with `node backend/scripts/build-studio-seed.js` if reviewed seed files change. It is not an admin synchronization script.

Deploy the backend after both migrations, verify `/api/products`, `/api/services`, `/api/branding`, then deploy the frontend. An old backend still serves its previous file catalog until upgraded. An upgraded backend requires the new tables and seed rows.

## Prices and shipping

- Glossy NFC: 1 QR ₹350, 2 QR ₹400. Existing product ID/slug retained as `premium-nfc-card` for old links/carts.
- Matte NFC: 1 QR ₹400, 2 QR ₹450, anti-scratch finish. New ID/slug `matte-nfc-card`.
- Slanted Acrylic Stand: existing quote-required base retained.
- Luxury T-Shaped Stand: existing ₹900/₹1,100 configurations retained.
- Additional QR customization: existing ₹50–₹100 range retained.
- Shipping & Packaging: ₹120 once per whole submitted order. No separate packaging fee or automatic discounts.

Express reads current database products, rejects unavailable products/configurations, ignores client-provided unit prices/shipping/totals and calculates the saved estimate. Unknown custom prices remain null/quote required. Historical orders keep their recorded prices and shipping; absent historical shipping is not backfilled with a new charge. The order flow remains a request/quote workflow with no online payment collected.

The requested advertisement price “₹400 with one” does not identify an existing package or unit. The user's follow-up “yes” confirmed no definition. Advertising stays Request a Quote until the owner identifies the exact offering and unit; no package was invented.

## Environment

No new environment variables. Keep the existing Render-only `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_HOSTNAMES`, `FRONTEND_URL`, `TRUST_PROXY`, `WHATSAPP_NUMBER`, `NODE_ENV=production`. Keep the existing public Vercel `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_TURNSTILE_SITE_KEY`. Never put a Supabase secret in a `VITE_` variable.

The existing Turnstile widget must allow the deployed hostname. Enquiry tokens use action `enquiry`; checkout continues using `checkout`. Supabase Auth CAPTCHA and SMTP settings are retained. Confirm actual email delivery and real Google/Turnstile flows after release; local tests cannot establish those external integrations.

Product images are existing public paths or HTTPS URLs. This release does not add a file-upload/storage policy. Customers management covers customers with submitted orders, not an unfiltered export of Auth accounts; it does not edit credentials or grant roles. Availability controls retire products while preserving historical order snapshots.

## Verification

Run `npm --prefix backend test`, `npm --prefix frontend test`, `npm --prefix frontend run lint`, `npm --prefix frontend run build`. Backend tests execute the migrations in real Postgres semantics through PGlite and cover public/private RLS, blocked browser writes, service-only RPC execution, membership checks, concurrent revisions/audit, customer grouping and analytics. HTTP tests check unauthorized management access. Price tests cover mixed products/quantities, one shipping charge, current catalog prices and disabled products.

`frontend/qa/studio-preview.html` is a development-only visual fixture importing the actual admin components. It is clearly labeled synthetic and excluded from production entry points. Rendered desktop/tablet/mobile checks are stored locally in `frontend/qa/studio-review/`; they are not evidence of live Supabase mutations or real account-email delivery. The public storefront renders using the actual local API. Direct interactive browser access was unavailable in this chat.

After rollout, verify the real admin account redirects to the dashboard, each sidebar screen loads actual database data, a permitted catalog change persists across reload, a non-admin receives 403, CAPTCHA-protected project submissions appear as enquiries, and order requests preserve the server-calculated shipping amount. Do not describe a release as live until those cloud changes are applied and verified.
