# Beyond Basic design and implementation

This is an in-place redesign of the existing React/Vite app. The Express API, source catalog, prices, customization utility, product mockups, FAQ/archive panels, and outbound inquiry behavior are retained.

## Visual system

### Website themes

The wordmark follows the supplied condensed white/red reference. `BrandWordmark` provides the same lettering in the navbar, mobile menu and admin sidebar; the homepage and footer use the same brand colour roles. `BEYOND` is white (`#f5f5f5`) on dark surfaces and charcoal (`#171717`) in light mode. `BASIC` stays red, using `#ff1616` on dark surfaces and the deeper `#c90000` on light surfaces for readable contrast at small logo sizes. These roles switch through the existing theme control and persistence. Product photographs and artwork retain their authored colours.

The navbar sun/moon control switches every route between dark and light. Semantic roles live in `src/theme.css`; UI styles use those roles for surfaces, text, controls, borders and status feedback. Dark retains the black studio presentation. Light uses warm ivory `#f7f5ef`, white elevated surfaces, charcoal text and dark actions. Actual photographs, card materials and the illustrated phone keep their original colours.

The shared ThemeProvider persists `bb-theme`, migrates the previous order-panel preference, synchronizes open tabs and updates the browser theme colour. A small head script applies the preference before the first paint. Dark is the default when no preference exists or storage is unavailable. CAPTCHA is recreated in the selected theme without bypassing verification. The former order-only switch is removed.

Deep black #080808, white #f5f5f5, neutral charcoal, thin gray outlines, and white pill CTAs. Anton provides editorial headings; DM Sans handles body and interface text. Body copy is 16px and form controls remain at least 16px to avoid mobile input zoom. Product illustrations retain scaled miniature lettering. Gold is retained on the luxury stand because it is an actual product feature.

The existing hero has a lightweight SVG chrome sculpture behind its NFC card. It uses gradients rather than a WebGL renderer or large image textures. No new runtime dependencies were added. The earlier reference image was not available in this chat; the implementation follows the user's written visual brief.

## Responsive behavior

The base CSS is the phone layout, with refinements at 600px and 901px. Hero artwork gets its own mobile composition; showcases stack image before copy. Service cards form a vertical composition on phones. Trust/delivery cards become a split layout on tablets. Forms use one column on narrow screens. The native dialog mobile menu includes staggered entrance/exit, focus containment, Escape support, scroll locking, and focus restoration.

The new Services section describes capabilities already represented in the catalog: artwork customization, NFC/QR setup, and business destinations. The 50+ businesses and Pan-India delivery details come from the user's redesign brief. No testimonials, client logos, specific delivery timelines, or additional service prices were invented.

## Motion and performance

Theme switching uses a 580ms circular snapshot reveal from the activating toggle's centre. The new theme is always the upper layer, so both dark-to-light and light-to-dark expand outward with the same movement. The radius reaches the furthest viewport corner without moving the document or changing scroll position. Existing colour transitions are suppressed only while snapshots are active; rapid toggles cancel the preceding reveal, and cross-tab updates stay immediate. Reduced motion, hidden documents, unsupported browsers and rejected snapshots use an instant theme change. The existing saved preference and cross-tab synchronization remain in place.

GSAP handles masked hero text, the chrome orbit, product reveals, the manifesto, service entrances, delivery parallax, the business counter, and footer typography. Hero pointer movement and magnetic CTAs are restricted to a fine desktop pointer. The orbit pauses outside the hero. Native scrolling is retained on phones/tablets; Lenis runs only on desktop and pauses while a dialog is open. CSS handles button/card interactions and price changes, avoiding the former Motion bundle for a single price fade.

Reduced motion is handled by GSAP media contexts and a CSS override. Media changes and unmounting clean up animation contexts, listeners, observers, and Lenis. The NFC demonstration is explicitly controlled by mobile users. Desktop scroll choreography yields to manual replay/reset so scrolling cannot undo a reset.

## Integration

All catalog data still comes through the existing Axios service. The default is same-origin /api; hosted deployments can set VITE_API_URL to their existing API. A same-origin production host must proxy /api to Express. No route was removed. #services, #delivery and #contact are additional anchors.

Product customization still includes variants, QR counts, destination, business name, notes, estimates, message preview, clipboard copy, and the validated WhatsApp/Instagram fallback. Service Explore controls reveal details and an Instagram inquiry CTA. No order, payment, or message is submitted automatically.

## Remaining client content

Existing product mockups, draft biography notice, illustrative archive concepts, unconfirmed stand pricing, and optional business WhatsApp number are preserved. Approved photographs and biography can replace the labeled draft material later.
