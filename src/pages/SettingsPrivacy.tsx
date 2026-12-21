// src/pages/SettingsPrivacy.tsx
// Settings → Privacy (DPDP consent spec section 5): Manage consents, Delete
// account, Privacy Policy and Terms links, Grievance Officer contact, and a
// "Request a copy or correction of my data" button. Switching a toggle writes
// a WITHDRAWN or GRANTED row at once and the effect below takes place without
// waiting for a release.
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ChevronRight, Mail, ShieldCheck, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import { Switch } from "@/components/ui/switch";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useConsentState } from "@/hooks/useConsentState";
import {
  CONSENT_TEXTS,
  clearAnalyticsCookies,
  enableTrackingNow,
  recordConsent,
  type ConsentCode,
} from "@/lib/consent";

type ToggleRow = {
  code: ConsentCode;
  label: string;
  effect: string;
};

/** Withdrawable consents on web (C8–C11 are app-only and not shown here). */
const TOGGLE_ROWS: ToggleRow[] = [
  { code: "C4", label: "Reward Partner (SuperCoin)", effect: "When off, we stop sending your identifier to the Reward Partner from your next order." },
  { code: "C5", label: "Marketing messages", effect: "When off, no promotional email, SMS, WhatsApp or push. Transactional and security messages continue." },
  { code: "C6", label: "Analytics and personalisation", effect: "When off, optional analytics and advertising scripts stop on the next page load and their cookies are deleted." },
  { code: "C7", label: "Location at checkout", effect: "When off, we stop asking for GPS and use your PIN code instead for future payments." },
];

export default function SettingsPrivacy() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuthContext();
  const { toast } = useToast();
  const { consentMap, isLoading, refetch } = useConsentState();
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const isGranted = (code: string) => consentMap[code]?.action === "GRANTED";

  const toggle = async (code: ConsentCode, next: boolean) => {
    if (busyCode) return;
    setBusyCode(code);
    try {
      await recordConsent(code, next ? "GRANTED" : "WITHDRAWN", "settings");
      // Effects take effect immediately on web (spec section 5).
      if (code === "C6") {
        if (next) enableTrackingNow();
        else clearAnalyticsCookies();
      }
      await refetch();
    } catch {
      toast({
        title: "Could not save your choice",
        description: "Please check your connection and try again.",
        variant: "destructive",
        duration: 4000,
      });
      await refetch();
    } finally {
      setBusyCode(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-lg px-4 py-10 text-center">
          <h1 className="text-xl font-bold">Settings, Privacy</h1>
          <p className="mt-2 text-sm text-muted-foreground">Please log in to manage your consents.</p>
          <button
            onClick={() => setLocation("/login")}
            className="mt-4 h-10 rounded-[10px] bg-[#6E1F86] px-5 text-sm font-semibold text-white"
          >
            Log in
          </button>
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-2xl px-4 pb-24 pt-6">
        <Link href="/profile" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to Profile
        </Link>
        <h1 className="text-2xl font-bold">Settings, Privacy</h1>

        {/* 1. Manage consents */}
        <section className="mt-5 rounded-2xl border bg-card p-4" data-testid="manage-consents">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold">Manage consents</h2>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading your consents…</p>
          ) : (
            <div className="divide-y">
              {/* C1 — not a toggle: the basis of the account */}
              <div className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium">Terms and Privacy (sign-up)</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    This is the basis of your account and cannot be switched off.{" "}
                    <Link href="/delete-account" className="font-medium text-primary underline">
                      Delete account
                    </Link>{" "}
                    instead.
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  {isGranted("C1") ? "Given" : "Not given"}
                </span>
              </div>

              {/* C2 — per order, not a toggle */}
              <div className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium">Recipient data (gifting)</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Given per gift, not as a switch. A recipient can ask for erasure at privacy@sabbpe.com.
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Per order
                </span>
              </div>

              {/* C3 — purchase acknowledgement, not withdrawable */}
              <div className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium">Checkout acknowledgement</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Given for each purchase; it cannot be withdrawn after the fact.
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Per order
                </span>
              </div>

              {TOGGLE_ROWS.map((row) => (
                <div key={row.code} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{row.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{row.effect}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground/80">{CONSENT_TEXTS[row.code]}</p>
                  </div>
                  <Switch
                    checked={isGranted(row.code)}
                    disabled={busyCode === row.code}
                    onCheckedChange={(v) => void toggle(row.code, v === true)}
                    aria-label={row.label}
                    data-testid={`consent-switch-${row.code}`}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Delete account */}
        <section className="mt-4 rounded-2xl border bg-card">
          <button
            type="button"
            onClick={() => setLocation("/delete-account")}
            className="flex w-full items-center gap-3 p-4 text-left"
          >
            <Trash2 className="h-5 w-5 text-destructive" />
            <span className="flex-1">
              <span className="block text-sm font-medium">Delete account</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Permanently remove your account and data, subject to our legal retention.
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </section>

        {/* 3. Privacy Policy and Terms links */}
        <section className="mt-4 rounded-2xl border bg-card">
          <Link href="/privacy" className="flex items-center gap-3 border-b p-4 text-sm font-medium">
            Privacy Policy
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </Link>
          <Link href="/terms" className="flex items-center gap-3 p-4 text-sm font-medium">
            Terms of Use
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </Link>
        </section>

        {/* 4. Grievance Officer */}
        <section className="mt-4 rounded-2xl border bg-card p-4 text-sm">
          <h2 className="text-base font-semibold">Grievance Officer</h2>
          <p className="mt-2 text-muted-foreground">
            Suresh S, CFO, One78 SabbPe Technology Solutions India Pvt. Ltd., HSR Layout, Sec 6, Bengaluru 560102.
            Complaints:{" "}
            <a href="mailto:privacy@sabbpe.com" className="font-medium text-primary underline">
              privacy@sabbpe.com
            </a>
            . We acknowledge within 48 hours and resolve within 30 days.
          </p>
        </section>

        {/* 5. Request a copy or correction */}
        <section className="mt-4 rounded-2xl border bg-card p-4">
          <a
            href={
              "mailto:privacy@sabbpe.com" +
              "?subject=" +
              encodeURIComponent("Request a copy or correction of my data") +
              "&body=" +
              encodeURIComponent(
                "Hello,\n\nI would like a copy of my personal data, and/or to correct it.\n\nRegistered mobile/email:\nOrder number(s), if any:\n\nThank you."
              )
            }
            className="flex items-center gap-3 text-sm font-medium text-primary"
            data-testid="request-data-copy"
          >
            <Mail className="h-5 w-5" />
            Request a copy or correction of my data
            <ChevronRight className="ml-auto h-4 w-4" />
          </a>
          <p className="mt-2 text-xs text-muted-foreground">
            Opens a pre-filled email to our privacy team.
          </p>
        </section>
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
