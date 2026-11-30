# Supabase accounts and orders

See `PRODUCTION_RELEASE.md` for the release settings and current deployment verification steps.

The implementation is ready to connect; no cloud project or credentials are included. Supabase Auth handles customer identity. Supabase Postgres stores orders, admin membership and status events. The public catalog remains in backend JSON; Express calculates prices from that catalog and saves immutable product/price snapshots with each order.

## Create the project

Create **Beyond Basic** in your Supabase organization. Keep its database password in your password manager. Once initialized, open **SQL Editor** and run `supabase/migrations/202611280001_orders.sql` once. Alternatively link the Supabase CLI to the new project and run `supabase db push`.

The migration creates `orders`, `admin_users`, `order_events`, row-level policies and an atomic admin update RPC. Browser users cannot write orders directly, grant admin or invoke the RPC. Customers can read their own orders; admins can read all. Express uses a private service-role key for validated writes.

## Authentication and CAPTCHA

In Supabase Auth:

- Enable email/password login and email confirmation; set minimum password length to **12**.
- Set Site URL to the deployed Vercel origin. Allow your site's `/login` redirects, including `?next=...` and `?reset=1`. An origin-restricted `/login**` pattern can match these query variants. Add localhost equivalents during development.
- Configure custom SMTP for production confirmation/reset emails. Supabase's default mail service is for development and has delivery restrictions.
- Create a Cloudflare **Turnstile** widget for your Vercel/custom hostname. Enable Turnstile in Supabase Auth → **Bot and Abuse Protection**, using the widget's secret. This is necessary to enforce CAPTCHA even when callers access Supabase Auth directly.

Sign-in, sign-up and password recovery send CAPTCHA tokens to Supabase. Checkout sends a fresh token to Express for Siteverify verification, including the `checkout` action and configured hostname. Missing keys fail closed. There is no production bypass. Official Turnstile test keys are for local testing only; production rejects known test secrets.

## Environment variables

Frontend `.env.local` / **Vercel**:

```dotenv
VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_OR_ANON_KEY
VITE_TURNSTILE_SITE_KEY=YOUR_PUBLIC_TURNSTILE_SITE_KEY
```

Backend `.env` / **Render**:

```dotenv
NODE_ENV=production
FRONTEND_URL=https://YOUR-VERCEL-SITE.vercel.app
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_PRIVATE_SECRET_OR_SERVICE_ROLE_KEY
TURNSTILE_SECRET_KEY=YOUR_PRIVATE_TURNSTILE_SECRET
TURNSTILE_HOSTNAMES=YOUR-VERCEL-SITE.vercel.app
TRUST_PROXY=1
WHATSAPP_NUMBER=917018859073
```

Get the URL and keys from Supabase project settings. The publishable/anon key is public; the secret/service-role key stays in Render/backend only. The application does not need the database password. Never commit real `.env` files. Restart/redeploy after changing values. Locally use `VITE_API_URL=/api`, local `FRONTEND_URL`, `TURNSTILE_HOSTNAMES=localhost,127.0.0.1`, and `TRUST_PROXY=0`.

## First admin

Create and confirm your account through the site first. In Supabase SQL Editor, replace the email below with your admin email and run:

```sql
insert into public.admin_users (user_id)
select id from auth.users
where lower(email) = lower('YOUR_ADMIN_EMAIL')
  and email_confirmed_at is not null
on conflict (user_id) do nothing;
```

Confirm one membership row was inserted. Refresh `/account`; **Manage orders** opens `/admin`. Repeat for other trusted admins. Sign-up metadata cannot assign this role. Delete a membership via SQL to revoke access; Express checks membership on every admin request.

## Customer and admin flow

1. Browsing stays public. Add to cart / Buy now prompts sign-in. Intended products are preserved in session storage and added after login in the same browser. Cart storage is separated by customer account.
2. Checkout collects contact/delivery details and fresh CAPTCHA. Express authenticates the verified user, validates fields/options, calculates authoritative prices and saves the order. Idempotency prevents duplicate requests on retry.
3. The saved reference appears in `/account`. WhatsApp remains optional; no message is sent automatically and no payment is collected.
4. Admins filter requests, inspect products/customization/customer details, accept or decline, and advance accepted → in production → ready → completed. Cancellation is available before completion. Version checks prevent overwriting another admin's changes; each update creates an audit event in the same transaction.
5. Customer-visible status notes appear in the account. Email/SMS status notifications are not included.

Contact/delivery data is now stored for fulfilment. Confirm retention/deletion rules and publish appropriate privacy information before accepting real customers. Configure Supabase backups/operator access for your plan. Render's ephemeral filesystem is not used for customer data.

## Verify

```powershell
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

Backend tests execute the migration in ephemeral Postgres-compatible PGlite and exercise actual row policies, grants, atomic status updates, audit events and stale-version rejection. API tests use a fake Supabase client for identity checks, authoritative pricing and idempotent retries. A live smoke test still requires your project: confirm email/reset delivery, CAPTCHA, order insertion, customer isolation, admin updates and production CORS.

Official references: [Supabase CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha), [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Turnstile verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
