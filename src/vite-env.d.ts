/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Cloudflare Turnstile site key (public). Empty/unset = no CAPTCHA widget on sign-up. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  /** UPI intent status-poll interval in ms (default 2000, min 500). */
  readonly VITE_UPI_POLL_INTERVAL_MS?: string;
  /** Hosted checkout base URL (default https://checkoutuat.sabbpe.com). */
  readonly VITE_CHECKOUT_URL?: string;
}

declare module "*.png" { const src: string; export default src; }
declare module "*.jpg" { const src: string; export default src; }
declare module "*.jpeg" { const src: string; export default src; }
declare module "*.svg" { const src: string; export default src; }
declare module "*.gif" { const src: string; export default src; }
declare module "*.webp" { const src: string; export default src; }
declare module "*.avif" { const src: string; export default src; }
