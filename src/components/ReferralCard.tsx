import { useEffect, useState } from "react";
import { Copy, Gift, Share2 } from "lucide-react";
import { useReferralConfig } from "@/hooks/useReferralConfig";
import { fetchMyReferralCode } from "@/api/referralApi";

/**
 * Profile card: the user's referral code with copy + share.
 * Share opens the device share sheet (Play Store link with the code in the
 * referrer param); if that is unavailable the whole message is copied.
 * Renders nothing while the referral program is off.
 */
export default function ReferralCard() {
  const config = useReferralConfig();
  const [code, setCode] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  useEffect(() => {
    if (!config.enabled) return;
    let active = true;
    fetchMyReferralCode()
      .then((r) => {
        if (!active) return;
        setCode(r.code || null);
        setShareUrl(r.shareUrl || "");
      })
      .catch(() => {
        /* card simply stays hidden */
      });
    return () => {
      active = false;
    };
  }, [config.enabled]);

  if (!config.enabled || !code) return null;

  const copy = async (text: string, which: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const shareText =
    `Join Gift360 and use my referral code ${code} to start saving on gift vouchers!`;

  const share = async () => {
    const url = shareUrl || config.playStoreUrl;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Gift360", text: shareText, url });
        return;
      }
    } catch {
      /* user cancelled — fall through to copy */
    }
    void copy(`${shareText} ${url}`, "link");
  };

  return (
    <section className="rounded-2xl border border-[#E8E3F2] bg-white p-4" data-testid="referral-card">
      <div className="flex items-start gap-2">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[rgba(151,71,255,0.12)] text-[#7C3AED]">
          <Gift className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-[#1a1a1a]">Refer a friend</h2>
          <p className="mt-0.5 text-[11px] leading-snug text-[#81789A]">
            They enter your code at sign-up and you earn{" "}
            <span className="font-semibold text-[#7C3AED]">{config.coins} SuperCoins</span>.
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1 rounded-[10px] border border-dashed border-[#C9B8F5] bg-[#F8F4FF] px-3 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-[#81789A]">Your code</p>
          <p className="text-[16px] font-extrabold tracking-[0.18em] text-[#5B2B99]" data-testid="referral-code">
            {code}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void copy(code, "code")}
          className="flex h-11 items-center gap-1 rounded-[10px] border border-[#DCD3FF] bg-[#EDEAFF] px-3 text-[11px] font-semibold text-[#7B5CFF] active:scale-[0.98]"
          aria-label="Copy referral code"
        >
          <Copy className="h-3.5 w-3.5" />
          {copied === "code" ? "Copied" : "Copy"}
        </button>
      </div>

      <button
        type="button"
        onClick={() => void share()}
        className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[linear-gradient(90deg,#9747FF,#5B2B99)] text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(151,71,255,0.3)] active:scale-[0.99]"
      >
        <Share2 className="h-4 w-4" />
        {copied === "link" ? "Link copied" : "Share Gift360 app"}
      </button>
    </section>
  );
}
