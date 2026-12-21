import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import DiwaliAuthShell from "@/components/DiwaliAuthShell";
import ShoppingMarketSelect from "@/components/ShoppingMarketSelect";
import PhoneCountrySelect, {
  GCC_PHONE_OTP_UNAVAILABLE,
  isPhoneOtpSupported,
  type PhoneCountryCode,
} from "@/components/PhoneCountrySelect";
import { useToast } from "@/hooks/use-toast";
import { useRegisterSendOtp } from "@/hooks/useRegisterSendOtp";
import { useRegisterVerifyOtp } from "@/hooks/useRegisterVerifyOtp";
import { useAuthContext } from "@/contexts/AuthContext";
import {
  peekPostLoginRedirect, consumePostLoginRedirect,
  savePrefillMobile, consumePrefillMobile,
} from "@/lib/postLoginRedirect";
import { decodeJwtPayload } from "@/api/authApi";
import { checkEmail } from "@/api/checkoutApi";
import { invalidEmailMessage } from "@/components/CheckoutGateDialog";
import TurnstileWidget, { turnstileEnabled, type TurnstileHandle } from "@/components/TurnstileWidget";
import { AGE_GATE_TEXT, recordConsent } from "@/lib/consent";

export default function Register() {
  const [, setLocation] = useLocation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState(() => consumePrefillMobile());
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountryCode>("IN");
  const fromSuperCoin = (peekPostLoginRedirect() ?? "").startsWith("/supercoin");
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  // Typo hint from the server email check ("Did you mean ...?"), shown once.
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [hintSeenFor, setHintSeenFor] = useState<string>("");
  const [mobileError, setMobileError] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(["", "", "", ""]);
  const otpRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  const [otpMsg, setOtpMsg] = useState("");
  // Cloudflare Turnstile token for send-OTP (single use; the widget is reset after each attempt).
  const [captchaToken, setCaptchaToken] = useState("");
  const turnstileRef = useRef<TurnstileHandle>(null);
  // Set when the widget cannot run (script blocked, widget error): let the person continue
  // without a token; the server decides whether that is accepted.
  const [captchaUnavailable, setCaptchaUnavailable] = useState(false);
  const captchaMissing = turnstileEnabled && !captchaToken && !captchaUnavailable;
  const registerSendOtpMutation = useRegisterSendOtp();
  const registerVerifyOtpMutation = useRegisterVerifyOtp();
  const { setUser } = useAuthContext();
  const { toast } = useToast();

  // DPDP (spec section 2, C1): unticked checkboxes; both must be ticked before
  // "Send OTP". Recording C1 is what lets verify-otp pass server-side.
  const [c1Accepted, setC1Accepted] = useState(false);
  const [ageAccepted, setAgeAccepted] = useState(false);
  const [consentSaving, setConsentSaving] = useState(false);

  const handleC1Toggle = async (checked: boolean) => {
    setConsentSaving(true);
    try {
      await recordConsent("C1", checked ? "GRANTED" : "WITHDRAWN", "signup");
      setC1Accepted(checked);
    } catch {
      toast({
        title: "Could not save your consent",
        description: "Please check your connection and try again.",
        variant: "destructive",
        duration: 4000,
      });
    } finally {
      setConsentSaving(false);
    }
  };


  const validateEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const validateMobile = (m: string) => /^[0-9]{10}$/.test(m);
  const phoneOtpSupported = isPhoneOtpSupported(phoneCountry);
  const validateOtp = (o: string[]) => o.every(d => d.length === 1);

  const validateForm = () => {
    let valid = true;
    setError(""); setNameError(""); setEmailError(""); setMobileError("");
    if (!fullName.trim()) { setNameError("Full name is required"); valid = false; }
    if (!email.trim()) { setEmailError("Email is required"); valid = false; }
    else if (!validateEmail(email)) { setEmailError("Please enter a valid email"); valid = false; }
    if (!phoneOtpSupported) { setError(GCC_PHONE_OTP_UNAVAILABLE); valid = false; }
    else if (!mobile.trim()) { setMobileError("Mobile number is required"); valid = false; }
    else if (!validateMobile(mobile)) { setMobileError("Please enter a valid 10-digit mobile number"); valid = false; }
    return valid;
  };

  const handleOtpInput = (index: number, value: string) => {
    if (!/^[0-9]?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError("");
    if (value && index < 3) {
      otpRefs[index + 1].current?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData("text").replace(/[^0-9]/g, "").slice(0, 4);
    if (pasted.length > 0) {
      const newOtp = pasted.split("").concat(Array(4).fill("")).slice(0, 4);
      setOtp(newOtp);
      const nextEmpty = newOtp.findIndex(d => !d);
      otpRefs[nextEmpty === -1 ? 3 : nextEmpty].current?.focus();
    }
  };

  const handleSendOtp = async (e: React.MouseEvent) => {
    e.preventDefault();
    setError(""); setOtpMsg(""); setOtpSent(false); setOtp(["", "", "", ""]);
    if (!phoneOtpSupported) { setError(GCC_PHONE_OTP_UNAVAILABLE); return; }
    if (!validateForm()) return;
    if (captchaMissing) { setError("Please wait for the security check to finish, then try again."); return; }

    // Task 4: instant server-side email check. Fails open if the call fails.
    try {
      const r = await checkEmail(email.trim());
      if (!r.valid && r.block) {
        setEmailError(invalidEmailMessage(r.reason) + (r.suggestion ? ` Did you mean ${r.suggestion}?` : ""));
        setEmailHint(r.suggestion ?? null);
        return;
      }
      if (r.suggestion && hintSeenFor !== email.trim()) {
        setEmailHint(r.suggestion);
        setHintSeenFor(email.trim());
        return; // show the hint once; pressing the button again continues
      }
    } catch {
      // carry on: the check is advisory here, payment start is the hard gate
    }
    setEmailHint(null);
    registerSendOtpMutation.mutate({ mobileNumber: mobile, email, captchaToken: captchaToken || undefined }, {
      // The token is single use: always fetch a fresh one after an attempt.
      onSettled: () => { turnstileRef.current?.reset(); },
      onSuccess: (data) => {
        if (data.alreadyRegistered) {
          toast({ title: "Already registered", description: "This mobile is already registered. Please login.", variant: "destructive", duration: 4000 });
          savePrefillMobile(mobile);
          setTimeout(() => setLocation("/login"), 1200); return;
        }
        if (data.success) {
          setOtpSent(true);
          setOtpMsg(data.message || "OTP sent successfully");
          toast({ title: "OTP sent", description: data.message || "OTP sent to your mobile", duration: 3000 });
        }
      },
      onError: (err: any) => {
        const msg = err?.response?.data?.message || err?.response?.data || "Failed to send OTP";
        setError(typeof msg === "string" ? msg : "Failed to send OTP");
      },
    });
  };

  const handleVerifyOtp = (e: React.MouseEvent) => {
    e.preventDefault();
    setError("");
    if (!phoneOtpSupported) { setError(GCC_PHONE_OTP_UNAVAILABLE); return; }
    const otpStr = otp.join("");
    if (!validateForm()) return;
    if (!validateOtp(otp)) { setError("Please enter a valid 4-digit OTP"); return; }
    registerVerifyOtpMutation.mutate({ fullName, email, mobileNumber: mobile, otp: otpStr }, {
      onSuccess: (data) => {
        if (data.success && data.token) {
          const payload = decodeJwtPayload(data.token);
          setUser({ name: fullName, email, mobile, token: data.token, clientId: payload.userId ?? "" });
          toast({ title: "Welcome to Gift360!", description: "Account created successfully", duration: 3000 });
          setTimeout(() => setLocation(consumePostLoginRedirect("/")), 400);
        } else {
          setError(data.message || "OTP verification failed");
        }
      },
      onError: (err: any) => {
        const d = err?.response?.data;
        const msg = typeof d === "string" ? d : d?.message || "Invalid OTP. Please try again.";
        setError(msg);
      },
    });
  };

  return (
    <DiwaliAuthShell
      page="signup"
      title={fromSuperCoin ? "One step to redeem" : "Get Started"}
      subtitle={
        fromSuperCoin
          ? "Create your account to turn SuperCoins into gift vouchers"
          : "Create your account to start gifting"
      }
      switchPrompt={
        <>
          Already have an account?{" "}
          <Link href="/login">
            <button className="font-bold text-[#D4650F] underline text-[12px]">Sign in</button>
          </Link>
        </>
      }
    >
      {error && (
        <div className="flex items-center gap-2 p-2 mb-2 rounded-xl border border-red-300 bg-red-50 text-red-600 text-[11px] font-medium">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Full Name input */}
      <div className="mb-2">
        <Input
          type="text"
          placeholder="Enter your full name"
          value={fullName}
          onChange={(e) => { setFullName(e.target.value); setNameError(""); setError(""); }}
          disabled={otpSent}
          className="h-9 rounded-[10px] border border-[#D9D9D9] bg-white text-black text-[16px] md:text-[16px] placeholder:text-[12px] placeholder:text-[#A6A4A4] focus-visible:ring-[#B5246F]/50 focus-visible:border-[#B5246F]"
        />
        {nameError && <p className="text-red-500 text-[11px] mt-0.5 font-medium">{nameError}</p>}
      </div>

      {/* Email input */}
      <div className="mb-2">
        <Input
          type="email"
          placeholder="Enter your email ID"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setEmailError(""); setError(""); setEmailHint(null); }}
          disabled={otpSent}
          className="h-9 rounded-[10px] border border-[#D9D9D9] bg-white text-black text-[16px] md:text-[16px] placeholder:text-[12px] placeholder:text-[#A6A4A4] focus-visible:ring-[#B5246F]/50 focus-visible:border-[#B5246F]"
        />
        {emailError && <p className="text-red-500 text-[11px] mt-0.5 font-medium">{emailError}</p>}
        {emailHint && !otpSent && (
          <p className="text-[11px] mt-0.5 text-[#5A5A5A]">
            Did you mean{" "}
            <button
              type="button"
              className="font-semibold text-[#B5246F] underline"
              onClick={() => { setEmail(emailHint); setEmailHint(null); setEmailError(""); setHintSeenFor(emailHint); }}
            >
              {emailHint}
            </button>
            ?
          </p>
        )}
      </div>

      <ShoppingMarketSelect />

      {/* Mobile input */}
      <div className="mb-2">
        <div className="flex items-center rounded-[10px] border border-[#D9D9D9] bg-white overflow-hidden">
          <PhoneCountrySelect
            value={phoneCountry}
            disabled={otpSent}
            onChange={(country) => {
              setPhoneCountry(country);
              setMobile("");
              setMobileError("");
              setError("");
            }}
          />
          <Input
            type="tel"
            placeholder="Enter mobile number"
            value={mobile}
            maxLength={phoneCountry === "IN" ? 10 : 15}
            onChange={(e) => {
              if (!/^[0-9]*$/.test(e.target.value)) return;
              setMobile(e.target.value); setMobileError(""); setError("");
            }}
            disabled={otpSent}
            className="h-9 border-0 bg-transparent text-black text-[16px] md:text-[16px] placeholder:text-[12px] placeholder:text-[#A6A4A4] focus-visible:ring-0 focus-visible:border-0"
          />
        </div>
        {mobileError && <p className="text-red-500 text-[11px] mt-0.5 font-medium">{mobileError}</p>}
        {!phoneOtpSupported && <p role="status" className="mt-1 text-[11px] text-amber-700">{GCC_PHONE_OTP_UNAVAILABLE}</p>}
      </div>

      {/* C1 + age gate (DPDP spec sections 2 and 6) — never pre-ticked */}
      <div className="mb-2 space-y-1.5">
        <label className="flex cursor-pointer items-start gap-2 text-[10px] leading-[1.45] text-[#4E4E4E]">
          <Checkbox
            checked={c1Accepted}
            disabled={consentSaving}
            onCheckedChange={(v) => void handleC1Toggle(v === true)}
            className="mt-0.5 data-[state=checked]:bg-[#6E1F86] data-[state=checked]:border-[#6E1F86]"
          />
          <span>
            I have read and agree to the{" "}
            <Link href="/terms" className="font-semibold text-[#B5246F] underline">
              Terms of Use
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-semibold text-[#B5246F] underline">
              Privacy Policy
            </Link>{" "}
            of Gift360 and consent to processing of my personal data for account
            creation, orders, payments, delivery of Vouchers, fraud prevention and
            legal compliance.
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 text-[10px] leading-[1.45] text-[#4E4E4E]">
          <Checkbox
            checked={ageAccepted}
            onCheckedChange={(v) => setAgeAccepted(v === true)}
            className="mt-0.5 data-[state=checked]:bg-[#6E1F86] data-[state=checked]:border-[#6E1F86]"
          />
          <span>{AGE_GATE_TEXT}</span>
        </label>
      </div>

      <TurnstileWidget ref={turnstileRef} onToken={setCaptchaToken} onUnavailable={() => setCaptchaUnavailable(true)} />

      {/* Send OTP / OTP verify */}
      {!otpSent ? (
        <button
          type="button"
          onClick={handleSendOtp}
          disabled={(!phoneOtpSupported || !validateMobile(mobile) || !validateEmail(email) || !fullName.trim() || captchaMissing || registerSendOtpMutation.isPending) || (!validateMobile(mobile) || !validateEmail(email) || !fullName.trim() || captchaMissing || registerSendOtpMutation.isPending || !c1Accepted || !ageAccepted || consentSaving)}
          className="w-full h-9 rounded-[10px] font-semibold text-[12px] text-white flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
          style={{
            background: "linear-gradient(180deg, #6E1F86 0%, #3A1458 100%)",
            boxShadow: "2px 4px 8px rgba(110, 31, 134, 0.3)",
          }}
        >
          {registerSendOtpMutation.isPending ? "Sending..." : "Send OTP"}
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" stroke="white" strokeWidth="2"/>
            <path d="M12 7V17M12 7L8 11M12 7L16 11" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      ) : (
        <div className="space-y-2">
          {/* 4-digit OTP boxes */}
          <div className="flex justify-center gap-2.5" onPaste={handleOtpPaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={otpRefs[i]}
                type="tel"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpInput(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                className="w-[46px] h-[46px] rounded-[10px] border border-[#C9C9C9] bg-white text-center text-[18px] font-semibold text-black focus:outline-none focus:border-[#B5246F] focus:ring-1 focus:ring-[#B5246F] transition-colors"
              />
            ))}
          </div>
          <button
            type="button"
            onClick={handleVerifyOtp}
            disabled={!validateOtp(otp) || registerVerifyOtpMutation.isPending}
            className="w-full h-10 rounded-[10px] font-semibold text-[12px] text-white flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
            style={{
              background: "linear-gradient(180deg, #6E1F86 0%, #3A1458 100%)",
              boxShadow: "2px 4px 8px rgba(110, 31, 134, 0.3)",
            }}
          >
            {registerVerifyOtpMutation.isPending ? "Verifying..." : "Verify"}
            {!registerVerifyOtpMutation.isPending && (
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="11" stroke="white" strokeWidth="2"/>
                <path d="M12 7V17M12 7L8 11M12 7L16 11" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>
          <p className="text-center text-[11px] text-[#4E4E4E]">
            Didn't Receive?{" "}
            <button type="button" onClick={handleSendOtp} disabled={captchaMissing} className="font-semibold text-[#B5246F] underline disabled:opacity-50">
              Resend OTP
            </button>
          </p>
        </div>
      )}

      {otpMsg && otpSent && <p className="text-emerald-600 text-[11px] mt-1 font-medium text-center">✓ {otpMsg}</p>}
    </DiwaliAuthShell>
  );
}
