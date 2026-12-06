# Google sign-in

The login page supports Supabase Google OAuth with PKCE, the existing email/password flows, and safe returns to cart/checkout. The Supabase browser client automatically exchanges the callback code. Google users enter the same customer account flow; admin access still requires membership in `admin_users` on the server.

## Activate the provider

1. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), select/create the Beyond Basic Google Cloud project. Configure the app branding, support contact, audience and basic identity scopes. Do not request Gmail, Drive or offline access.
2. Create an OAuth client of type **Web application**. Authorized JavaScript origin: `https://client-1-mridul.vercel.app`. Authorized redirect URI: `https://fxkkccetrumowyivzwmu.supabase.co/auth/v1/callback`.
3. Open [Supabase Google provider](https://supabase.com/dashboard/project/fxkkccetrumowyivzwmu/auth/providers?provider=Google). Enter the Client ID and Client Secret privately, enable Google, and save. Leave nonce checks enabled and email required. These credentials belong in Supabase only, never Vite variables, source control, or chat.
4. In Supabase Auth URL Configuration, set Site URL to `https://client-1-mridul.vercel.app` and allow `https://client-1-mridul.vercel.app/login**` as a redirect. Retain the password reset URL allowance.
5. While Google's app is in Testing, add intended testers in Audience. For public launch, publish the OAuth app and complete any verification Google requires.
6. Verify on the deployed login page: Google sign-in, cancellation, cart return, sign-out/re-sign-in and ordinary customer/admin authorization. Provider setup is required before a real Google account can complete sign-in.

The page checks the public Supabase Auth settings before starting OAuth; unavailable/disabled providers produce a recoverable message instead of leaving the site. No frontend redeploy is required when the provider is enabled. Email authentication retains Turnstile protection. Google OAuth uses Google's identity flow and Supabase PKCE validation, not the email/password CAPTCHA token.

Google mark source: [official Google Identity branding asset](https://developers.google.com/static/identity/images/g-logo.png). Setup reference: [Supabase Google Auth guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
