# Beyond Basic release

The current source includes public browsing, login/sign-up/password recovery, account-scoped carts, authenticated order submission, customer order progress and an administrator order desk. The home hero stays on the original NFC card design. No online payment is collected.

## Deployment settings

Use the existing services, not new duplicate projects. Vercel root: `frontend`, output: `dist`. `frontend/vercel.json` runs `npm run build:production`, which blocks publication when public Auth/CAPTCHA configuration is missing and rejects private Supabase keys before bundling. Normal `npm run build` remains available for code verification without cloud credentials. Vercel environment changes require a new build.

Set these public values in Vercel Production:

| Name | Value |
| --- | --- |
| `VITE_API_URL` | `https://beyond-basic-backend.onrender.com/api` |
| `VITE_SUPABASE_URL` | `https://fxkkccetrumowyivzwmu.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public key from the same Supabase project |
| `VITE_TURNSTILE_SITE_KEY` | Public key from the production Turnstile widget |

Render root: `backend`, build: `npm ci`, start: `npm start`, health path: `/api/health`. Use Node 24 LTS for both services. Set the variables in `backend/.env.production.example`; private values must be entered directly into Render. The backend health response lists `accounts`, `orders` and `admin` when this version is deployed. This identifies the code version, not a successful live configuration check.

The source can be checked without disclosing private values:

```powershell
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

From each service's own directory, `npm run check:production` checks environment configuration and prints variable names/readiness only. It never prints key values. It does not verify email delivery, live CAPTCHA or administrator membership.

## CAPTCHA

Create a managed Cloudflare Turnstile widget for `client-1-mridul.vercel.app`. Add a custom domain if one is used. Pre-clearance is not needed. Set the widget's public site key in Vercel and its secret in Render as `TURNSTILE_SECRET_KEY`. Set `TURNSTILE_HOSTNAMES` to the allowed production hostnames, without scheme/path.

Also enable Turnstile in Supabase Authentication → Bot and Abuse Protection using that secret. The application passes CAPTCHA to sign-in, sign-up and recovery. Supabase must enforce it on direct Auth calls too. Checkout uses a fresh, hostname/action-verified token on Express. Official test keys belong only in development; production checks reject them.

## Email and first administrator

Configure custom SMTP in Supabase Authentication before enabling public sign-ups. Supabase's default mail service is restricted to project-team addresses and is not a production email sender. Verify sender/domain requirements with the chosen provider. Keep its credentials in Supabase, not in the frontend or Git.

Create the owner's account through the website and confirm its email. Grant only that confirmed account through the Supabase SQL procedure in `SUPABASE_SETUP.md`, or from a trusted server environment with the private Supabase key:

```powershell
cd backend
npm run admin:check -- --email OWNER_EMAIL
npm run admin:grant -- --email OWNER_EMAIL
```

The grant command is an explicit operator action; it does not create an account, set a password or grant roles from public sign-up metadata. After granting, sign in again or refresh the account. Admin sign-in redirects to `/admin/dashboard`; `/admin` remains a compatible redirect. There is no shared hardcoded admin password.

## Release verification

Check the live store after deploying the backend, then the frontend:

1. Public catalog and product variants load with the supplied images and exact INR prices.
2. Anonymous cart/order/admin routes prompt sign-in. Non-admin accounts cannot access the dashboard/API.
3. Email confirmation and password reset arrive through the configured sender; expired links recover clearly.
4. Add a real product selection, complete CAPTCHA and submit a clearly marked test request. Verify its saved reference in the customer account and Supabase. This stores data; remove test records deliberately when no longer needed.
5. As an admin, find that request by reference/name, accept it, add a customer-facing note, advance production → ready → completed, and inspect its history.
6. Confirm a second customer cannot read that request. Confirm stale simultaneous updates return a conflict rather than overwriting each other.
7. Check real phone hardware, production CAPTCHA and the final custom domain. Responsive viewport tests are not a physical-device test.

The privacy page describes the current data use. The owner should confirm the intended retention/removal process before taking real requests. No shipment notification, automatic WhatsApp message or online payment processing is claimed. Catalog editing and service enquiry management are implemented in the separate admin workspace; see STUDIO_UPGRADE.md for its migrations and release order.

## Development preview

`/qa/workspace-preview.html` provides a clearly labeled local fixture for dashboard/account interaction and failure testing. It uses synthetic orders and a mock client adapter, is guarded by `import.meta.env.DEV`, is not an application route and is not a Vite production entry point. Backend authorization is always enforced independently.

GitHub Actions checks both packages on push/PR. Production environment checks stay on the hosting platform so private keys never enter GitHub logs. The old particle/portrait experiment is archived outside `public`; it is not the landing hero or a production asset.

Sources: [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Supabase CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha), [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/).
