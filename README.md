# Beyond Basic

A minimal, dark Vite + React + TypeScript digital showroom, backed by a modular Express REST API. Uses the existing frontend and backend directories. No database, checkout, or payment collection.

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

Frontend: http://localhost:5173 · API: http://localhost:5000/api. Environment files are optional locally because the same defaults are built in. Avoid overwriting an existing `.env` file.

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

- `frontend/src/sections/`: five main experiences — cinematic hero, scroll-driven NFC connection, editorial product collection, manifesto, and personal contact. Customization, FAQs, and creative archive live in an accessible native dialog.
- `frontend/src/components/`: reusable navigation, product illustrations, accessible native dialog, and product mockups. The former scrapbook components and preloader have been removed.
- `frontend/src/hooks/useAnimations.ts`: scoped GSAP/ScrollTrigger and Lenis lifecycle with reduced-motion support.
- `frontend/src/services/api.ts` and `types/`: Axios service and typed response data.
- `frontend/src/utils/`: INR formatting, inquiry message creation, validated WhatsApp URLs, and product visual selection.
- `backend/src/data/`: editable JSON source of truth for products, profile, categories, projects, FAQs, and socials.
- `backend/src/controllers/`, `routes/`, `middleware/`: REST handlers, ID validation, security headers, rate limiting, CORS, and error responses.
- `backend/test/`: integration tests for API contracts, prices, errors, and CORS.

All requested endpoints return `{ "data": ... }`; errors return `{ "error": { "message": "..." } }`. Detail endpoints accept a product ID/slug or project ID.

## Inquiry behavior

The builder includes product, variant, optional additional QR codes, destination, business name, and notes. Known base prices and the QR range are shown separately. Unknown stand prices stay `null` and display Quote Required. Estimates are not final invoices. Copy Inquiry copies a message for manual Instagram DM. It does not create an order or send/store personal details on the API.

Set `WHATSAPP_NUMBER` in `backend/.env` to a confirmed international number with country code, digits only, then restart the backend. Only valid configured numbers produce a URL-encoded `wa.me` inquiry link; otherwise Instagram is used. `FRONTEND_URL` accepts a comma-separated origin allowlist. Set `VITE_API_URL` before building for a hosted API.

## Client content still required

- Mridul's approved portrait and biography.
- Actual product photographs and final artwork; existing visuals are labeled illustrations, and QR patterns are decorative examples.
- Real portfolio projects and approved project assets; current concepts are labeled demos.
- Confirmed slanted acrylic stand price and exact additional QR customization charges.
- Optional confirmed business WhatsApp number.
- Final domain and a raster social-share cover for broad Open Graph compatibility (current source cover is SVG).

## Production

Run `npm run build` in frontend and serve `frontend/dist` using an HTTPS static host. Run `npm start` in backend with a process manager and production `FRONTEND_URL`. The frontend defaults to same-origin `/api`; configure a reverse proxy to Express or set `VITE_API_URL` to your publicly reachable HTTPS API before building. The site remains a single page with expandable product specifications, zoom dialogs, services, and an inquiry panel, so no server-side SPA routing rewrite is required. Google Fonts require a network connection; system fallbacks remain available. See `frontend/DESIGN.md` and `frontend/qa/verification.md` for the redesign and verification notes.

