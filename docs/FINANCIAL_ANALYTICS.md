# Financial analytics implementation

## Data and accounting policy

- Revenue is recognized on order completion, not on request submission or payment receipt. Values use INR integer paise. No cash/payment ledger is implied.
- Gross profit = recorded product revenue less discount, plus shipping charged, minus purchase/manufacturing cost.
- Contribution profit = gross profit minus packaging, item additional costs, actual carrier shipping, processing fees and order additional costs.
- Net profit is unavailable because overheads, tax and refunds are not recorded. The interface must not substitute contribution profit for net profit.
- Unknown monetary inputs remain null. Explicit zero is supported. A mixed complete/incomplete period must not display a partial total as complete profit.
- Product costs are private, per configuration. New order snapshots freeze those costs and the order's selling-price snapshot; later catalogue/cost changes cannot rewrite them. Legacy orders get unknown historical costs, never today's costs.
- Additional QR quotations require a confirmed full unit selling price. The ₹120 customer shipping charge is revenue, not an assumed carrier expense. Actual carrier cost is recorded once per order.
- Shared order amounts are allocated in proportion to pre-discount product revenue, or quantities for a fully known zero-value order. Cumulative integer allocation conserves every paise. Missing revenue prevents invented allocations.
- Completed-month comparisons are supplied only for adjacent fully covered, closed calendar months; zero denominators and missing data show unavailable. India time defines dates.

## Checklist

- [x] Audit existing schema, authentication, queries, caches and integrated screens.
- [x] Add private cost/snapshot/audit tables and service-only versioned write functions.
- [x] Implement exact calculations, allocations and monthly/product aggregation.
- [x] Add guarded cached API endpoints and targeted invalidation.
- [x] Integrate monthly charts, product economics and order profitability/editor.
- [x] Test missing data, rounding, loss, discounts, historical snapshots and access isolation.
- [x] Finish responsive interaction checks and production build verification.
- [x] Apply additive migrations and deploy backend before frontend.

Taste is not installed. Impeccable is used under the user's prior approval; the existing studio visual language is retained.

## Integration and privacy

No new pages or runtime dependencies were introduced. The monthly overview is part of `/admin/dashboard`; unit economics opens inside the existing product editor; order profitability appears inside the existing order detail. The charts use accessible HTML/SVG with currency-formatted descriptions, selectable months and a tabular monthly breakdown. Missing values interrupt the margin line instead of drawing a false zero.

The new `backend/src/routes/finance.js` endpoints are under `/api/admin/finance`: `monthly`, `products/:id` and `orders/:id`. Product costs and order actuals are saved through versioned PUTs; every correction requires a source/reason and writes an audit event in the same database transaction. A stale editor receives HTTP 409. Price validation uses integer paise, while target margin uses basis points.

Migration `202612100002_financial_analytics.sql` adds `studio_product_costs`, `studio_order_financials`, `studio_finance_events`, the insert/completion triggers, calculation/aggregation functions and service-only write functions. Migration `202612100003_independent_financial_totals.sql` keeps known order expenses available independently of missing quoted revenue; product allocations remain unavailable until their weights are known. Both are additive and applied. RLS permits authorized admin reads and blocks customer reads; browser roles cannot write or invoke the financial RPCs. Customer order JSON and public catalog responses never contain private costs. Membership is checked on every HTTP request before any cache lookup.

## Cache policy

Financial API responses use the existing bounded, fail-open Redis cache-aside service: 60-second TTL, versioned keys scoped by admin UUID and normalized date/product/order filters. The `finance`, `orders` and `catalog` generation tags prevent stale in-flight reads from being stored after invalidation. Financial writes invalidate `finance`; existing order/status and catalog writes invalidate their tags. Redis failure falls back to the database. Permissions and writes are never cached.

TanStack Query retains current data during revalidation, deduplicates requests and separates private user scopes. Financial/product/order mutations invalidate the relevant monthly, unit and order queries. Initial loads use the existing skeleton system; refreshes retain content. Logout/account changes cancel and remove private cache data. No financial values are persisted in localStorage.

## Admin operation

1. Open a product and select a configuration. Use **Record / update costs** to enter invoice-backed purchase/manufacturing, packaging, planned shipping and other variable costs. Blank means unknown; enter `0` only if confirmed. A target contribution margin produces a recommended price rounded up to the next paise. This does not automatically change catalog prices.
2. Open an order and use **Record / correct actual amounts** to confirm full selling prices (including quoted QR work), discounts and actual shipping/processing costs. Actual carrier shipping is once per order, regardless of quantities. Previously created orders do not inherit later cost changes.
3. Complete the order through the existing status workflow. Its private frozen record enters the recognized monthly totals. Correct missing legacy amounts using source documents, rather than applying current costs retroactively.

The displayed maximum discount is a **break-even ceiling for recorded variable costs**, not a promise of profitability after unrecorded fees/overheads/taxes. Recommended price is `ceil(variable cost / (1 - target margin))`, not cost markup. Definitions follow [gross-profit](https://www.xero.com/us/glossary/calculate-gross-profit/), [margin](https://www.xero.com/us/glossary/calculate-margin/) and [contribution-margin](https://www.shopify.com/blog/what-is-contribution-margin) terminology; the exact operational classification is stated above.

## Verification and release

On 10 December 2026, the backend suite passed **52/52** tests, including real Redis hits, invalidation, stale-read fencing and outage fallback, HTTP role guards, private-table RLS, SQL allocations, history preservation and costs independent of unknown revenue. The frontend suite passed **34/34** tests, including exact money input and financial query invalidation. Impeccable changed-file detection returned no findings.

The additive migration was applied to the configured Supabase project. A read-only check confirmed one private snapshot for the one existing order and no invented product cost records. Its incomplete December revenue/costs correctly remain null. No real order or catalog price was changed for testing. Backend commit `b9efd22` deployed successfully on Render; the health check returned 200 and the anonymous finance request returned 401.

Frontend lint, TypeScript and the production environment guard/build passed. The existing lazy-loaded Three.js bundle still produces the >500 kB Vite warning; financial charts add no charting dependency and remain split from the storefront. Desktop/mobile screenshots and browser checks covered unit-cost editing, variant switching, selectable months, incomplete data and the order expense chart/editor. Initial skeleton/error variants are exercised through the development-only QA adapters.

The Vercel financial interface was verified against real authenticated records in all three integrated screens, without console errors. The current catalog price remained ₹349 while an older order retained its ₹350 snapshot. Unconfirmed quote prices and missing costs remained unavailable. Private cost entry controls opened correctly; no financial amounts were invented or saved to production during verification. GitHub frontend/backend CI and the Vercel deployment checks passed for release `d610161`. The final follow-up adds the independent-total regression test, clearer empty-state copy and specifically matched financial skeletons.

Required environment variables are unchanged: the existing server-side `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `REDIS_URL`, production origins and CAPTCHA settings, plus existing frontend `VITE_API_URL`, Supabase publishable configuration and `VITE_TURNSTILE_SITE_KEY`. Never use a server secret in a Vite variable.

Release order: apply the additive SQL migration once, deploy the backward-compatible backend to Render, then deploy the frontend to Vercel. Check `/api/health`, anonymous denial on financial endpoints and the authenticated live dashboard/product/order views. Roll back application code if necessary; do not delete the financial tables or snapshots to roll back a UI deployment.

## Remaining accounting limits

There is no payment settlement, refunds, tax, overhead, inventory valuation or general ledger in the existing application. This release reports recognized order revenue, gross profit and contribution profit; it does not claim cash collection or accounting net profit. Real unit costs and legacy actuals still require admin entry from reliable source documents. Historical product results use allocated shared order amounts and all configurations combined. There are no synthetic sales in production; fixtures exist only in excluded development QA entries.
