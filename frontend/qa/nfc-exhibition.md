# Shared product stage

The /nfc route now uses one sticky product stage, one WebGL canvas, and three in-place product selectors. The prior section navigation/wheel interception controller was removed. Native scrolling drives a GSAP ScrollTrigger timeline: the product rolls into its presentation pose while the opening headline transitions to the selected product title. Thumbnail changes animate only the outgoing and incoming model weights, palette, title, copy, and price. They do not move the page's scroll position.

Pointer hover supplies a small tilt; drag controls yaw and pitch within bounded angles. Mobile retains vertical touch scrolling. Rotate/reset buttons provide a keyboard-accessible alternative. Reduced-motion and renderer failure paths use a static product image with the same product selector and ordering form. Product rendering is lazy-loaded and pauses when settled or the tab is hidden.

The card, slanted stand, and luxury T-shaped stand keep existing catalog prices, configurations, photos and checkout behavior. Selecting a product in either the stage or ordering form updates the same state. Flat artwork crops and stand models remain presentation geometry; supplied product photographs are available under Photos & specifications.

The live Dialed reference was inspected through scrolling and product-selector clicks. The observed shared-stage behavior informed the interaction; its assets, code, beverage branding and decorative objects are not used.

Browser checks: desktop scroll rotation, in-place thumbnail switching with unchanged scroll position and one canvas, rotation control, mobile stage and selector layout, and selected slanted stand retaining Quote required in the order form. Prior data tests cover all product prices and configurations.

## Reload and mobile cleanup

Removed the temporary gallery photograph during WebGL loading. The renderer fades in after readiness; a faint material silhouette is the only visual loading placeholder. True rendering errors and reduced motion retain a static image fallback. The visible stage now contains only the selected product heading, purchase panel and three photo selectors. Drag remains available; keyboard focus on the product inspection region supports Left/Right rotation and Escape reset. Mobile has a dedicated large sans-serif title, purchase panel beneath, larger central product and bottom thumbnail row. Reload checks confirmed no normal-loading photo element, removed decorative captions and no mobile overflow.

## Order panel redesign

The former Make it yours form is replaced by editable product rows and a separate order summary. Rows use catalog photos, variant prices, quantity controls, optional extra QR counts and removal. Continue to order commits the draft to the existing cart and opens the existing checkout. Browsing stage thumbnails does not add products; Customize & order prepares the selected product without changing existing draft rows.

Dark/light controls apply only to the order panels, preserving the green section background. The preference is stored locally. The reference informed the table and summary composition; discount vouchers, warranty claims and fabricated delivery fees were not added.

Verified in the browser: light and dark panel colors, 390px mobile reflow without horizontal overflow, a two-card 2-QR selection showing ₹800 base and ₹100–₹200 extra QR range, a slanted stand making the final total Quote required, and both lines arriving correctly at checkout. Test cart entries were removed afterward. Frontend tests pass (11); TypeScript, lint and production build pass. The existing lazy Three bundle size warning remains.
