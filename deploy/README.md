# Deployment checks for the December web scan

## Frontend

Build in clean, separate release workspaces. Never promote a UAT bundle to production.
The tracked .env targets UAT. Run npm run build -- --mode uat for UAT.
For production use npm run build only with reviewed production settings. Without
overrides the tracked defaults must cause this command to fail. CI must supply a
complete public environment including payment settings, not just the site URL.

Required URL settings checked by buildEnvironment.ts
- VITE_SABBPE_FRONTEND_URL, VITE_AUTH_API_URL, VITE_BRAND_API_URL, VITE_GIFTCARD_API_URL
- VITE_PAYMENT_API_URL, VITE_PAYMENT_RETURN_URL, VITE_PAYMENT_RETURN_BACKEND_URL
- VITE_MAIL_URL, VITE_ATOM_SCRIPT_URL, VITE_EASEBUZZ_PAYMENT_URL, VITE_EASEBUZZ_CALLBACK_URL
- VITE_API_BASE_URL is checked when populated. Confirm same-origin routing if omitted.

Set VITE_PAYMENT_ENV to uat in UAT. Production requires the provider-approved
value in VITE_PAYMENT_ENV and an independent CI pin in the non-Vite process variable
GIFT360_APPROVED_PRODUCTION_PAYMENT_ENV. Do not derive the pin from the build.
The guard verifies origins and basic URL structure. Verify exact paths, provider
settings and account selection against the signed-off deployment manifest.
No private material belongs in VITE_* variables. The production manifest and
deployment overrides still need infrastructure confirmation.

Run node deploy/check.mjs uat dist or node deploy/check.mjs production dist.
Ship the entire matching dist including THIRD-PARTY-NOTICES.txt. The Vite plugin
reads package notices for JS chunk modules, including lazy chunks and nested
Victory licenses. Missing npm texts use the reviewed copies listed in
licenses/SOURCES.md. Recheck them whenever dependencies change.

Include deploy/frontend.conf in the frontend Apache VirtualHost. Keep the header and restricted-path sections for
both proxy and static hosting. Only use the rewrite section for Apache static hosting with
dist as DocumentRoot. Preserve existing access restrictions and API proxy exclusions.
Keep only one frame policy owner when proxying preview. Remove any old broad CSP and home-page error document. Serve /favicon.ico from the build.
Run apachectl configtest before a reload. Check frame-ancestors on the HTML response.

The main policy is generated in webSecurity.ts. The build hashes static React style blocks
and the bundled Sonner stylesheet. Review console CSP messages on UAT for login/OTP,
modal scroll lock, checkout, product images, QR codes, analytics and animation. Dynamic
catalogue image hosts and third-party runtime styles need verification on actual pages.
Add only approved asset origins. Verify a missing file returns 404 and a direct visit
to /cart returns the application.
