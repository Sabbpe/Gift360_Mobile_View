// Existing-user C1 notice, shown at login for accounts created before this
// release. The user may accept or decline; either choice is appended to the
// consent log. This rollout contains only the Terms/Privacy consent (C1).
import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useConsentState } from "@/hooks/useConsentState";
import { AGE_GATE_TEXT, CONSENT_TEXTS, recordConsent } from "@/lib/consent";

export default function ConsentNoticeStep() {
  const { hasConsent, isLoading, synced, refetch } = useConsentState();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [c1, setC1] = useState(false);
  const [ageAccepted, setAgeAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dismissedThisSession, setDismissedThisSession] = useState(false);

  const c1Granted = hasConsent("C1");

  useEffect(() => {
    if (!isLoading && synced && !c1Granted && !dismissedThisSession) setOpen(true);
  }, [isLoading, synced, c1Granted, dismissedThisSession]);

  const handleC1Toggle = async (checked: boolean) => {
    if (saving) return;
    setSaving(true);
    try {
      // Ticking is the affirmative action: write the decision immediately.
      await recordConsent("C1", checked ? "GRANTED" : "WITHDRAWN", "signup");
      setC1(checked);
      await refetch();
    } catch {
      toast({
        title: "Could not save your choice",
        description: "Please check your connection and try again.",
        variant: "destructive",
        duration: 4000,
      });
    } finally {
      setSaving(false);
    }
  };

  const decline = async () => {
    if (saving) return;
    setSaving(true);
    try {
      // Save an explicit "Not now" choice even when the box was never ticked.
      await recordConsent("C1", "WITHDRAWN", "signup");
      setC1(false);
      setDismissedThisSession(true);
      setOpen(false);
      await refetch();
    } catch {
      toast({
        title: "Could not save your choice",
        description: "Please check your connection and try again.",
        variant: "destructive",
        duration: 4000,
      });
    } finally {
      setSaving(false);
    }
  };

  const accept = () => {
    if (!c1 || !ageAccepted || saving) return;
    setDismissedThisSession(true);
    setOpen(false);
    toast({ title: "Your consent has been saved.", duration: 3000 });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[12000] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy notice"
      data-testid="consent-notice-step"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <h2 className="text-lg font-bold text-[#30284A]">Terms and Privacy</h2>

        <label className="mt-4 flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-[#4E4E4E]">
          <Checkbox
            checked={c1}
            disabled={saving}
            onCheckedChange={(v) => void handleC1Toggle(v === true)}
            className="mt-0.5 data-[state=checked]:bg-[#6E1F86] data-[state=checked]:border-[#6E1F86]"
            data-testid="consent-notice-c1"
          />
          <span>{CONSENT_TEXTS.C1}</span>
        </label>

        <label className="mt-3 flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-[#4E4E4E]">
          <Checkbox
            checked={ageAccepted}
            disabled={saving}
            onCheckedChange={(v) => setAgeAccepted(v === true)}
            className="mt-0.5 data-[state=checked]:bg-[#6E1F86] data-[state=checked]:border-[#6E1F86]"
            data-testid="consent-notice-age-gate"
          />
          <span>{AGE_GATE_TEXT}</span>
        </label>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => void decline()}
            disabled={saving}
            className="h-10 flex-1 rounded-[10px] border text-sm font-medium disabled:opacity-50"
            data-testid="consent-notice-decline"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={accept}
            disabled={!c1 || !ageAccepted || saving}
            className="h-10 flex-1 rounded-[10px] bg-[#6E1F86] text-sm font-semibold text-white disabled:opacity-50"
            data-testid="consent-notice-accept"
          >
            {saving ? "Saving..." : "Accept and continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
