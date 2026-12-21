// src/components/ConsentNoticeStep.tsx
// Existing-user notice (DPDP consent spec section 6): users who signed up
// before this release never saw the new notice, so on their first login a
// full-screen step shows the sign-up notice, the C1 checkbox for the new text
// version, and C5 and C6 as unticked optional switches. C1 is written only
// when they tick it. Declining still lets them view orders and saved vouchers,
// but buying and gifting stay blocked until C1 is accepted — purchase paths
// re-open this step by dispatching gift360:consent-required.
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useConsentState } from "@/hooks/useConsentState";
import {
  CONSENT_TEXTS,
  SIGNUP_NOTICE,
  enableTrackingNow,
  recordConsent,
} from "@/lib/consent";

export const CONSENT_REQUIRED_EVENT = "gift360:consent-required";
const SEEN_KEY = "g360.consent.c1NoticeSeen";

/** Purchase paths call this: false means "stop, the notice step is open instead". */
export function requireC1Consent(hasC1: boolean): boolean {
  if (hasC1) return true;
  window.dispatchEvent(new CustomEvent(CONSENT_REQUIRED_EVENT));
  return false;
}

export default function ConsentNoticeStep() {
  const { hasConsent, isLoading, synced, refetch } = useConsentState();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [c1, setC1] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [saving, setSaving] = useState(false);

  const c1Granted = hasConsent("C1");

  // First login after release: show once (localStorage), unless a purchase
  // path re-opens it with the event.
  useEffect(() => {
    if (isLoading || !synced || c1Granted) return;
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
    if (!seen) setOpen(true);
  }, [isLoading, synced, c1Granted]);

  useEffect(() => {
    const onRequired = () => setOpen(true);
    window.addEventListener(CONSENT_REQUIRED_EVENT, onRequired);
    return () => window.removeEventListener(CONSENT_REQUIRED_EVENT, onRequired);
  }, []);

  const markSeen = () => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // ignore
    }
  };

  const decline = () => {
    markSeen();
    setOpen(false);
  };

  const accept = async () => {
    if (!c1 || saving) return;
    setSaving(true);
    try {
      await recordConsent("C1", "GRANTED", "signup");
      // Optional switches: write only what was actually ticked (never carry
      // old opt-ins forward — spec section 6).
      if (marketing) await recordConsent("C5", "GRANTED", "settings");
      if (analytics) {
        await recordConsent("C6", "GRANTED", "settings");
        enableTrackingNow();
      }
      markSeen();
      setOpen(false);
      await refetch();
      toast({
        title: "Thanks — you're all set",
        description: "Your consents have been saved.",
        duration: 3000,
      });
    } catch {
      toast({
        title: "Could not save your consent",
        description: "Please check your connection and try again.",
        variant: "destructive",
        duration: 4000,
      });
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const [noticeBody] = SIGNUP_NOTICE.split("Read the full ");

  return (
    <div
      className="fixed inset-0 z-[12000] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy notice"
      data-testid="consent-notice-step"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <h2 className="text-lg font-bold text-[#30284A]">Your data, your choice</h2>
        <p className="mt-2 text-[11px] leading-relaxed text-[#4E4E4E]">
          {noticeBody}
          Read the full{" "}
          <Link href="/privacy" className="font-semibold text-[#B5246F] underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/terms" className="font-semibold text-[#B5246F] underline">
            Terms
          </Link>
          .
        </p>

        <label className="mt-4 flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-[#4E4E4E]">
          <Checkbox
            checked={c1}
            disabled={saving}
            onCheckedChange={(v) => setC1(v === true)}
            className="mt-0.5 data-[state=checked]:bg-[#6E1F86] data-[state=checked]:border-[#6E1F86]"
            data-testid="consent-notice-c1"
          />
          <span>{CONSENT_TEXTS.C1}</span>
        </label>

        <div className="mt-3 space-y-2 rounded-lg border p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#30284A]">Marketing messages</p>
              <p className="text-[10px] text-[#81789A]">Optional. Off unless you switch it on.</p>
            </div>
            <Switch checked={marketing} disabled={saving} onCheckedChange={setMarketing} aria-label="Marketing messages" />
          </div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#30284A]">Analytics and personalisation</p>
              <p className="text-[10px] text-[#81789A]">Optional. Off unless you switch it on.</p>
            </div>
            <Switch checked={analytics} disabled={saving} onCheckedChange={setAnalytics} aria-label="Analytics" />
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={decline}
            disabled={saving}
            className="h-10 flex-1 rounded-[10px] border text-sm font-medium disabled:opacity-50"
            data-testid="consent-notice-decline"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={() => void accept()}
            disabled={!c1 || saving}
            className="h-10 flex-1 rounded-[10px] bg-[#6E1F86] text-sm font-semibold text-white disabled:opacity-50"
            data-testid="consent-notice-accept"
          >
            {saving ? "Saving..." : "Accept and continue"}
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-[#81789A]">
          You can view orders either way; buying and gifting need the first option.
        </p>
      </div>
    </div>
  );
}
