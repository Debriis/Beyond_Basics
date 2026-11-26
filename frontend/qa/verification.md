# Verification — 21 November 2026

- Frontend `npm run build`: passed (TypeScript + Vite).
- Frontend `npm run lint`: passed.
- Frontend `npm test`: 4/4 passed. The script now explicitly enables Node 22.13 type stripping; Node emits its experimental-feature notice.
- Backend `npm test`: 4/4 passed, including API envelopes, exact prices, error cases, and CORS. Run outside the sandbox because sandbox local sockets were blocked.
- Browser checks: 320, 375, 390, 430, 768, 1024, and 1440px. No horizontal document overflow. No clipped interface headings/body copy; temporary transformed artwork is intentionally contained by its visual panel.
- At 320px: mobile menu, Escape/focus return, product navigation, variant selection, inquiry fields, estimate, quote-required pricing, FAQ expansion, archive panel, and service Explore/Enquire verified. Product zoom and Escape dismissal were also verified at 390px.
- Inquiry: 2-QR card (INR 400) + 2 extra codes produces INR 500–600; business name, destination and notes appear in the generated message. Inputs/selects/textareas compute to 16px.
- NFC: replay, website destination, and reset verified on mobile.
- No browser console errors or warnings observed during the checked flows.
- No external messages or orders were submitted. Physical iOS/Android devices were not available; widths were tested through browser viewport emulation.
- Reduced-motion handling was reviewed in source; runtime OS media emulation was not exposed by the connected browser.

Final production output: CSS about 10.70 KB gzip; application JavaScript about 104 KB gzip; animation JavaScript about 49.31 KB gzip. Existing Google Fonts remain external, with preconnect and system fallbacks.
