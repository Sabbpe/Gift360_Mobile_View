// src/components/MarketingConsentCard.tsx
// DPDP C5 (spec sections 2 and 5): marketing is offered after the first
// successful order, and always in Settings. Optional — declining (or just
// closing) leaves transactional messages untouched and never blocks anything.
import { useEffect, useState } from "react";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useConsentState } from "@/hooks/useConsentState";
import { CONSENT_TEXTS, recordConsent } from "@/lib/consent";

const PROMPTED_KEY = "g360.consent.c5Prompted";

export default function MarketingConsentCard() {
  const { isAuthenticated } = useAuthContext();
  const { hasConsent } = useConsentState();
  const { toast } = useToast();
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      if (localStorage.getItem(PROMPTED_KEY) === "1") return;
    } catch {
      return;
    }
    if (hasConsent("C5")) {
      try {
        localStorage.setItem(PROMPTED_KEY, "1");
      } catch {
        // ignore
      }
      return;
    }
    setVisible(true);
  }, [isAuthenticated, hasConsent]);

  const close = () => {
    try {
      localStorage.setItem(PROMPTED_KEY, "1");
    } catch {
      // ignore
    }
    setVisible(false);
  };

  const accept = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await recordConsent("C5", "GRANTED", "orders");
      close();
      toast({ title: "You're on the list", description: "We'll keep you posted on offers.", duration: 3000 });
    } catch {
      toast({
        title: "Could not save your choice",
        description: "Please try again.",
        variant: "destructive",
        duration: 4000,
      });
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      className="mx-auto mb-4 w-full max-w-xl rounded-xl border border-[rgba(151,71,255,0.25)] bg-[rgba(151,71,255,0.08)] p-4"
      data-testid="marketing-consent-card"
    >
      <p className="text-sm font-semibold text-[#7C3AED]">Want offers and updates?</p>
      <p className="mt-1 text-xs text-[#5B2B99]">{CONSENT_TEXTS.C5}</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => void accept()}
          disabled={saving}
          className="h-9 rounded-lg bg-[#6E1F86] px-4 text-xs font-semibold text-white disabled:opacity-50"
          data-testid="marketing-consent-accept"
        >
          {saving ? "Saving..." : "Yes, sign me up"}
        </button>
        <button
          type="button"
          onClick={close}
          disabled={saving}
          className="h-9 rounded-lg border px-4 text-xs font-medium disabled:opacity-50"
          data-testid="marketing-consent-decline"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
