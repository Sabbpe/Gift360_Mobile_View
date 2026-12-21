import { useEffect, useRef, useState } from "react";

const hosts = new Set(import.meta.env.MODE === "production"
  ? ["pay.easebuzz.in", "hyd-pay.easebuzz.in"]
  : ["testpay.easebuzz.in"]);

export function inlineCardCheckoutUrl(paymentUrl: string): URL | null {
  try {
    const url = new URL(paymentUrl);
    const key = /^\/(?:v2\/)?pay\/([a-z0-9]+)\/?$/i.exec(url.pathname)?.[1];
    if (!key || url.protocol !== "https:" || url.port || url.username || url.password || !hosts.has(url.hostname)) {
      return null;
    }
    return new URL(`/v2/pay/${key}?iframe=true`, url.origin);
  } catch {
    return null;
  }
}

export default function InlineCardCheckout({ url, onComplete }: { url: URL; onComplete: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== url.origin || event.source !== frame.current?.contentWindow) return;
      let message = event.data;
      if (typeof message === "string") {
        try { message = JSON.parse(message); } catch { return; }
      }
      switch (message?.event) {
        case "PAGE_LOADED":
          frame.current?.contentWindow?.postMessage(JSON.stringify({
            event: "INITIALIZE_IFRAME",
            data: { channel: window.matchMedia("(pointer: coarse)").matches ? "MOBILE" : "WEB" },
          }), url.origin);
          break;
        case "CHECKOUT_DATA_FETCH_ERROR":
          setFailed(true);
          break;
        case "payment-response":
        case "TRANSACTION_COMPLETED":
          onComplete();
          break;
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [url, onComplete]);

  return failed ? <p role="alert" className="px-3 pb-3 text-sm text-red-800">Card checkout could not load.</p> : (
    <iframe ref={frame} title="Secure card details" src={url.href} allow="payment" referrerPolicy="no-referrer"
      sandbox="allow-forms allow-scripts allow-same-origin allow-popups"
      onError={() => setFailed(true)}
      onLoad={() => {
        try {
          const result = frame.current?.contentWindow?.location;
          if (result?.origin === window.location.origin && /^\/payment-result\/?$/.test(result.pathname)) {
            onComplete();
          }
        } catch {
          // Provider and bank pages are cross-origin.
        }
      }}
      className="h-[min(62dvh,540px)] w-full rounded-xl border border-violet-100 bg-white" />
  );
}
