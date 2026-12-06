import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * Cloudflare Turnstile (CAPTCHA) widget for the sign-up form.
 *
 * Enabled only when VITE_TURNSTILE_SITE_KEY is set at build time. With no key the
 * component renders nothing and the form behaves exactly as before, so this can be
 * deployed before the backend CAPTCHA mode is switched on.
 *
 * The token is single use: call reset() on the ref after every send-OTP attempt and
 * the widget fetches a fresh one.
 *
 * Fail-open in the browser: if Cloudflare's script cannot load (ad blocker, firewall) or
 * the widget reports an error, onUnavailable() is called so the form can let the person
 * continue without a token. Only the server decides whether a missing token is rejected
 * (auth.captcha.mode = ENFORCE); while it is OFF or LOG, sign-up keeps working.
 */

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const TURNSTILE_SITE_KEY: string =
  ((import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? "").trim();

/** True when a site key is configured, i.e. the form must collect a token. */
export const turnstileEnabled = TURNSTILE_SITE_KEY.length > 0;

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromise = null; // allow a retry on the next mount
        reject(new Error("Turnstile script failed to load"));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

export interface TurnstileHandle {
  /** Discard the used token and fetch a new one. */
  reset: () => void;
}

interface Props {
  /** Called with the token when solved, and with "" when it expires or errors. */
  onToken: (token: string) => void;
  /** Called when the check cannot run at all (script blocked, or the widget errored). */
  onUnavailable?: () => void;
}

const TurnstileWidget = forwardRef<TurnstileHandle, Props>(({ onToken, onUnavailable }, ref) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;
  const [loadFailed, setLoadFailed] = useState(false);

  useImperativeHandle(ref, () => ({
    reset: () => {
      onTokenRef.current("");
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    },
  }));

  useEffect(() => {
    if (!turnstileEnabled) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !boxRef.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(boxRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "light",
          callback: (token: string) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(""),
          "error-callback": () => {
            onTokenRef.current("");
            onUnavailableRef.current?.();
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
          onUnavailableRef.current?.();
        }
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, []);

  if (!turnstileEnabled) return null;
  return (
    <div className="flex flex-col items-center my-2">
      <div ref={boxRef} />
      {loadFailed && (
        <p className="text-red-500 text-[11px] mt-1 font-medium text-center">
          Security check could not load. You can still continue.
        </p>
      )}
    </div>
  );
});

TurnstileWidget.displayName = "TurnstileWidget";
export default TurnstileWidget;
