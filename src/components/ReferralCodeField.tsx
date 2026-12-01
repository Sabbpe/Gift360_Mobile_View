import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { validateReferralCode } from "@/api/referralApi";

type Props = {
  enabled: boolean;
  value: string;
  onChange: (value: string) => void;
};

/**
 * "Have a referral code?" — collapsed by default, opens when a code was passed
 * in the link (?ref=). Validates on blur so the user sees an error before
 * finishing sign-up. Hidden entirely while the program is off.
 */
export default function ReferralCodeField({ enabled, value, onChange }: Props) {
  const [open, setOpen] = useState(Boolean(value));
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<"idle" | "valid" | "invalid">("idle");

  useEffect(() => {
    if (value) setOpen(true);
  }, [value]);

  if (!enabled) return null;

  const check = async () => {
    const code = value.trim();
    if (!code) {
      setStatus("idle");
      return;
    }
    setChecking(true);
    try {
      setStatus((await validateReferralCode(code)) ? "valid" : "invalid");
    } catch {
      setStatus("idle");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mb-2" data-testid="referral-code-field">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="text-[11px] font-semibold text-[#B5246F] underline"
      >
        {open ? "Hide referral code" : "Have a referral code?"}
      </button>
      {open && (
        <div className="mt-1.5">
          <Input
            value={value}
            onChange={(e) => {
              onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16));
              setStatus("idle");
            }}
            onBlur={() => void check()}
            maxLength={16}
            placeholder="Enter referral code"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="h-9 rounded-[10px] border border-[#D9D9D9] bg-white text-black text-[12px] tracking-[0.12em] placeholder:tracking-normal placeholder:text-[#A6A4A4] focus-visible:ring-[#B5246F]/50 focus-visible:border-[#B5246F]"
          />
          {checking && <p className="mt-0.5 text-[11px] text-[#5A5A5A]">Checking…</p>}
          {!checking && status === "valid" && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-600">
              <CheckCircle2 className="h-3 w-3" /> Referral code applied
            </p>
          )}
          {!checking && status === "invalid" && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-red-500">
              <XCircle className="h-3 w-3" /> Invalid referral code
            </p>
          )}
        </div>
      )}
    </div>
  );
}
