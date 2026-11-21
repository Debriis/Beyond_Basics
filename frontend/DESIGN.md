# Creative direction / Beyond Basic

## System

Five main experiences: hero, connection, collection, philosophy, person/contact. Near-black `#0B0B0B`, charcoal `#171717`, ivory `#F3F0E9`, muted `#999999`, and sparing champagne `#D8B56A`. Typography is limited to Anton and DM Sans. No scrapbook styling, handwritten labels, stickers, looping floats, or preloader.

## Reference study

https://www.enigmascult.com/ was inspected in a browser. The inspected opening used a central visual composition, sparse utility navigation, editorial typography, and image-led storytelling. Scroll inspection showed horizontal movement between manifesto compositions. These observations informed scene scale, negative space, and pacing. Its code, assets, exact layouts, branding, and unobserved animations were not reused.

## Four signature moments

1. Hero: a short GSAP entrance reveals masked lines and resolves the product into position. No loading delay.
2. Connection: GSAP ScrollTrigger moves a card toward a phone, pulses a signal, and reveals an example destination. Desktop uses a CSS sticky scene with native scrolling, without a GSAP pin or scroll lock. Mobile uses an ordinary vertically scrolling scene. A manual replay and reset remain available. The destination options are previews, not real NFC actions or payments.
3. Collection: three alternating editorial showcases reveal the object and accompanying details. Variants use a brief Motion opacity transition, disabled for reduced motion. Specs expand inline; product zoom uses a native modal dialog.
4. Footer: oversized typography resolves with scroll. Other page content is static, avoiding repeated fade-up patterns.

Lenis is connected to the GSAP ticker and ScrollTrigger; it ignores modal scrolling and is destroyed during cleanup. Reduced motion removes scroll choreography and leaves all essential controls available.

## Retained functionality

Product information, prices, profile, projects, socials, categories, and FAQs still come from the existing Express API through the typed Axios service. The inquiry panel preserves known base prices, unknown prices, per-QR ranges, destination selection, business name, notes, message preview, clipboard copy, and validated WhatsApp fallback to Instagram. FAQs and the creative archive are available as panel views. Nothing sends an order or processes a payment.

## Assets required

All product objects are explicitly labeled design mockups. Replace them with approved Beyond Basic product photographs when supplied. Mridul's introduction remains marked as a draft until approved. The archive concepts remain labeled demonstrations. The slanted stand base price and optional business WhatsApp number remain unconfirmed.
