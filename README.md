# Beyond Basic

A minimal, dark Vite + React + TypeScript digital showroom with Express APIs, Supabase customer authentication, CAPTCHA-protected order requests and an admin dashboard. No payment collection. Configure a new Supabase project using [the setup guide](docs/SUPABASE_SETUP.md); accounts and ordering fail closed until connected. Browsing stays public.

## Run locally

Use Node.js 22.12+ (or a current compatible LTS release). Dependencies are already installed in this workspace. On a fresh checkout run `npm install` separately in `backend` and `frontend`.

Open two terminals from this directory:

```powershell
cd backend
Copy-Item .env.example .env
npm run dev
```

```powershell
cd frontend
Copy-Item .env.example .env
npm run dev
```

Frontend: http://localhost:5173 · API: http://localhost:5000/api. Public catalog defaults work locally; account/order features require the Supabase and Turnstile variables documented in the setup guide. Avoid overwriting an existing `.env` file.

## Checks

```powershell
cd frontend
npm run lint
npm test
npm run build
```

```powershell
cd backend
npm test
```

## Architecture

- `frontend/src/pages/`: home, catalog, product detail, services, combined studio/contact, cart, checkout details, bulk order, inquiry, FAQ, experience, and creative archive routes. Reusable content lives in `frontend/src/sections/`.
- `frontend/src/components/`: shared route navigation, footer, supplied product image display, accessible image-zoom dialog, and the homepage brand-card illustration.
- `frontend/src/hooks/useAnimations.ts`: scoped GSAP/ScrollTrigger and Lenis lifecycle with reduced-motion support.
- `frontend/src/services/api.ts` and `types/`: Axios service and typed response data.
- `frontend/src/utils/`: INR formatting, inquiry message creation, validated WhatsApp URLs, and product visual selection.
- `backend/src/data/`: editable JSON source of truth for products, profile, categories, projects, FAQs, and socials.
- `backend/src/controllers/`, `routes/`, `middleware/`: REST handlers, ID validation, security headers, rate limiting, CORS, and error responses.
- `backend/test/`: integration tests for API contracts, prices, errors, and CORS.

All requested endpoints return `{ "data": ... }`; errors return `{ "error": { "message": "..." } }`. Detail endpoints accept a product ID/slug or project ID.

## Inquiry behavior

The builder includes product, variant, optional additional QR codes, destination, business name, and notes. Known base prices and the QR range are shown separately. Unknown stand prices stay `null` and display Quote Required. Estimates are not final invoices. Copy Inquiry copies a message for manual Instagram DM. It does not create an order or send/store personal details on the API.

The confirmed business WhatsApp is +91 7018859073. The catalog profile provides this default, with an optional `WHATSAPP_NUMBER` environment override for the inquiry builder. Cart ordering uses `BUSINESS_WHATSAPP` in `frontend/src/utils/order.ts`; update that constant too if the business number changes. `FRONTEND_URL` accepts a comma-separated origin allowlist. Set `VITE_API_URL` before building for a hosted API.

## Cart and WhatsApp ordering

On a product page, choose a variant, quantity, QR options and destination. Add to cart / Buy now requires sign-in and preserves intended items through login. Carts are stored locally per account. `/checkout` collects delivery details and fresh CAPTCHA, then saves a validated order request in Supabase through Express. `/account` shows customer order status; `/admin` allows trusted admins to accept/decline and track production, readiness and completion. A saved request can also be discussed through WhatsApp. Contact/address details are stored for fulfilment; they are never saved in cart localStorage. No payment or automatic WhatsApp message is sent.

`/bulk-order` adds quantities of products and variants to the same cart. No bulk discount is assumed. Known prices, QR ranges multiplied by quantity, and products requiring a quote remain distinct. Shipping is confirmed by the business. Studio and contact are combined at `/studio`; the old `/contact` URL redirects to `/studio#connect`. GSAP animates page typography, catalog imagery, product galleries, menus, and order panels, respecting reduced motion and cleaning up on route changes.

## Client content still required

- Mridul's approved portrait and biography.
- Final customer artwork and any further approved product images. The seven supplied images are now used throughout the site.
- Real portfolio projects and approved project assets; current concepts are labeled demos.
- Confirmed slanted acrylic stand price and exact additional QR customization charges.
- Final domain and a raster social-share cover for broad Open Graph compatibility (current source cover is SVG).

## Production

Run `npm run build` in frontend and serve `frontend/dist` using an HTTPS static host. Run `npm start` in backend with a process manager and production `FRONTEND_URL`. The frontend defaults to same-origin `/api`; configure a reverse proxy to Express or set `VITE_API_URL` to your publicly reachable HTTPS API before building. The site uses React Router pages. Configure your static host to fall back to `index.html` for application routes, while serving existing assets normally and keeping `/api` routed to Express. Google Fonts require a network connection; system fallbacks remain available. See `frontend/DESIGN.md` and `frontend/qa/verification.md` for the redesign and verification notes.

## Multi-page navigation and supplied product images (26 November 2026)

The site now uses React Router with distinct routes:

- `/`: focused brand homepage with hero, a short explanation, philosophy, and product CTA.
- `/products`: catalog with category filters and supplied product images.
- `/products/:slug`: product detail gallery, image zoom, variant prices, features, specifications, cart actions, and customization link.
- `/services`, `/studio`: information pages, with all contact and social details in The Studio.
- `/cart`, `/checkout`, `/bulk-order`: selection, customer details, and bulk quantities for WhatsApp order requests.
- `/experience`: retained NFC simulation using the supplied card image.
- `/inquiry?product=...&variant=...`: customization and copyable inquiry, with URL-based product/variant selection.
- `/faq`, `/work`: questions and demo archive pages.
- Unknown paths show the branded not-found page.

Buy now continues through sign-in and CAPTCHA-protected checkout to a saved order request. WhatsApp discussion is optional after submission. It does not accept payment or automatically send messages.

Seven user-supplied PNGs are copied without modification into `frontend/public/products/supplied/`. Source filenames are recorded in its `PROVENANCE.md`. Backend product JSON now references these galleries and image descriptions. Source prices are unchanged. Customization displays the supplied image as a reference; entering a business name does not alter the artwork.

Production hosting must serve `frontend/dist/index.html` for application routes such as `/products/premium-nfc-card` (SPA fallback), while serving real static assets normally and proxying `/api` to Express. Vite already supports direct route refresh locally. For Nginx, the application location typically uses `try_files $uri $uri/ /index.html;`, with `/api/` configured separately for the backend.
## Homepage animation restoration

The homepage uses the earlier black NFC card as a brand illustration, separate from actual inventory images. The supplied images remain unchanged in the product galleries and a compact homepage collection preview. Mobile visitors can swipe the preview horizontally.

The hero entrance staggers individual SplitType characters and choreographs the card and supporting copy with GSAP. The card has a gentle float that pauses offscreen and when the tab is hidden, plus a pointer tilt on desktop. The manifesto and footer typography have their scroll entrances again. Reduced-motion preferences remove these spatial animations. GSAP media contexts, SplitType wrappers, listeners, and pointer tweens are cleaned up on route exit.

## Immersive NFC exhibition

Visit /nfc from the NFC cards navigation entry. It uses the real catalog, one lazy-loaded Three.js/React Three Fiber canvas, native scroll-driven product rotation, three in-place thumbnail selectors, drag inspection, and the existing cart. Reduced motion, rendering errors, or the still-image control provide a normal-scroll image presentation. See frontend/qa/nfc-exhibition.md for architecture, texture constraints, and missing back artwork. Install the updated frontend dependencies with npm ci before running or deploying.
