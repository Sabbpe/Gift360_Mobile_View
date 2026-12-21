// src/components/CookieConsentBanner.tsx
// DPDP C6 (spec section 2): cookie banner on first visit with Accept all,
// Reject non-essential and Choose. Nothing optional runs until a choice is
// made; declining leaves sign-up, browsing and purchase fully working.
import { useEffect, useState } from "react";
import {
  CONSENT_TEXTS,
  clearAnalyticsCookies,
  enableTrackingNow,
  getLocalConsent,
  recordConsent,
} from "@/lib/consent";

type Choice = "GRANTED" | "WITHDRAWN";

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Only show when no choice has been recorded yet (never pre-ticked).
    if (!getLocalConsent("C6")) setVisible(true);
  }, []);

  const decide = async (action: Choice) => {
    if (saving) return;
    setSaving(true);
    try {
      await recordConsent("C6", action, "cookies");
      if (action === "GRANTED") enableTrackingNow();
      else clearAnalyticsCookies();
      setVisible(false);
    } catch {
      // Keep the banner up: the choice was not saved, so nothing may run.
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[11000] border-t bg-white/95 px-4 py-3 shadow-[0_-6px_18px_rgba(0,0,0,0.12)] backdrop-blur"
      role="region"
      aria-label="Cookie preferences"
      data-testid="cookie-consent-banner"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-foreground">Your choice, your data</p>
          {choosing ? (
            <label className="mt-1 flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-muted-foreground">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={analyticsAllowed}
                onChange={(e) => setAnalyticsAllowed(e.target.checked)}
                data-testid="cookie-consent-choose"
              />
              <span>{CONSENT_TEXTS.C6}</span>
            </label>
          ) : (
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              We use optional analytics and advertising cookies to improve your
              experience. Essential cookies always run. You can change this later
              in Settings, Privacy.
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void decide("GRANTED")}
            disabled={saving}
            className="h-9 rounded-md bg-[#6E1F86] px-3 text-xs font-semibold text-white disabled:opacity-50"
            data-testid="cookie-accept-all"
          >
            Accept all
          </button>
          <button
            type="button"
            onClick={() => void decide("WITHDRAWN")}
            disabled={saving}
            className="h-9 rounded-md border px-3 text-xs font-medium disabled:opacity-50"
            data-testid="cookie-reject"
          >
            Reject non-essential
          </button>
          {!choosing && (
            <button
              type="button"
              onClick={() => setChoosing(true)}
              disabled={saving}
              className="h-9 rounded-md border px-3 text-xs font-medium disabled:opacity-50"
              data-testid="cookie-choose"
            >
              Choose
            </button>
          )}
          {choosing && (
            <button
              type="button"
              onClick={() => void decide(analyticsAllowed ? "GRANTED" : "WITHDRAWN")}
              disabled={saving}
              className="h-9 rounded-md bg-[#6E1F86] px-3 text-xs font-semibold text-white disabled:opacity-50"
            >
              Save
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
