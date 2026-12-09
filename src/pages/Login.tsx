import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import DiwaliAuthShell from "@/components/DiwaliAuthShell";
import { useSendOtp } from "@/hooks/useSendOtp";
import { useLoginWithOtp } from "@/hooks/useLoginWithOtp";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { catalogueMarkets, isCatalogueMarket, setCatalogueMarket, useCatalogueMarket } from "@/lib/catalogueMarket";
import {
  savePostLoginRedirect, peekPostLoginRedirect, consumePostLoginRedirect,
  savePrefillMobile, consumePrefillMobile,
} from "@/lib/postLoginRedirect";

export default function Login() {
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const isSessionExpired = searchParams.includes("session=expired");
  const [mobile, setMobile] = useState(() => consumePrefillMobile());
  const market = useCatalogueMarket();
  const [dialCode, setDialCode] = useState("+91");
  const [error, setError] = useState("");
  const [mobileError, setMobileError] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const otpRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  const [otpSent, setOtpSent] = useState(false);
  const [otpMsg, setOtpMsg] = useState("");
  const sendOtpMutation = useSendOtp();
  const loginWithOtpMutation = useLoginWithOtp();
  const { user, setUser } = useAuthContext();
  const { toast } = useToast();

  // Already logged in (valid, unexpired session): skip the form and go where they were headed.
  // Also covers a fresh OTP login, since setUser() makes `user` non-null.
  const redirectedRef = useRef(false); // guards against a second run (e.g. React StrictMode in dev)
  useEffect(() => {
    if (!user || isSessionExpired || redirectedRef.current) return;
    redirectedRef.current = true;
    setLocation(consumePostLoginRedirect("/"));
  }, [user, isSessionExpired]);

  // Remember an explicit ?redirect=/path so we can return there after login.
  const redirectParam = new URLSearchParams(searchParams).get("redirect");
  useEffect(() => { savePostLoginRedirect(redirectParam); }, [redirectParam]);
  // Use the URL param directly: the effect above saves it to sessionStorage only after first render.
  const fromSuperCoin =
    (redirectParam ?? peekPostLoginRedirect() ?? "").startsWith("/supercoin") ||
    new URLSearchParams(searchParams).get("src") === "flipkart";

  useEffect(() => {
    if (isSessionExpired) {
      const t = setTimeout(() => window.history.replaceState({}, "", "/login"), 5000);
      return () => clearTimeout(t);
    }
  }, [isSessionExpired]);

  const validateMobile = (m: string) => /^[0-9]{10}$/.test(m);
  const validateOtp = (o: string[]) => o.every(d => d.length === 1);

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

  const handleSendOtp = (e: React.MouseEvent) => {
    e.preventDefault();
    setError(""); setOtpMsg(""); setOtpSent(false); setOtp(["", "", "", ""]);
    if (!mobile.trim()) { setMobileError("Mobile number is required"); return; }
    if (!validateMobile(mobile)) { setMobileError("Please enter a valid 10-digit mobile number"); return; }
    setMobileError("");
    sendOtpMutation.mutate({ mobileNumber: mobile }, {
      onSuccess: (data) => {
        if (data.notRegistered) {
          // New user: carry the number over to sign-up instead of a dead-end error.
          savePrefillMobile(mobile);
          toast({ title: "Let's create your account", description: "This number is new to Gift360. It only takes a moment.", duration: 3000 });
          setLocation("/register");
          return;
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

  const handleOtpLogin = (e: React.MouseEvent) => {
    e.preventDefault();
    setError("");
    const otpStr = otp.join("");
    if (!validateMobile(mobile)) { setError("Please enter a valid mobile number"); return; }
    if (!validateOtp(otp)) { setError("Please enter a valid 4-digit OTP"); return; }
    loginWithOtpMutation.mutate({ mobileNumber: mobile.trim(), otp: otpStr }, {
      onSuccess: (data) => {
        if (data.token && data.userInfo) {
          setUser({
            name: data.userInfo.name, email: data.userInfo.email, mobile: data.userInfo.mobile,
            token: data.token, clientId: data.userInfo.clientId,
          });
          toast({ title: "Welcome back!", description: data.message || "Login successful", duration: 3000 });
          // Redirect happens in the effect above once `user` is set.
        } else { setError(data.message || "OTP login failed"); }
      },
      onError: (err: any) => {
        const d = err?.response?.data;
        const msg = typeof d === "string" ? d : d?.message || "OTP login failed. Please try again.";
        setError(msg);
      },
    });
  };

  return (
    <DiwaliAuthShell
      page="login"
      title={fromSuperCoin ? "Redeem your SuperCoins" : "Get Started"}
      subtitle={
        fromSuperCoin
          ? "Log in with your mobile number to turn SuperCoins into gift vouchers"
          : "Enter your mobile number to continue"
      }
      switchPrompt={
        <>
          Don't have an account?{" "}
          <Link href="/register">
            <button className="font-bold text-[#D4650F] underline text-[12px]">Sign up</button>
          </Link>
        </>
      }
    >
      {isSessionExpired && (
        <div className="flex items-center gap-2 p-2 mb-2 rounded-xl border border-amber-300/30 bg-amber-50 text-amber-700 text-[11px] font-medium">
          <AlertCircle size={14} className="shrink-0" />
          <span>Your session has expired. Please login again.</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-2 mb-2 rounded-xl border border-red-300 bg-red-50 text-red-600 text-[11px] font-medium">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <label className="mb-2 grid gap-1 text-xs font-medium">
        Shopping country
        <select className="h-9 rounded-[10px] border border-[#D9D9D9] bg-white px-2.5"
          value={market} onChange={event => {
            if (isCatalogueMarket(event.target.value)) setCatalogueMarket(event.target.value);
          }}>
          {Object.entries(catalogueMarkets).map(([code, item]) => <option key={code} value={code}>{item.label}</option>)}
        </select>
      </label>
      {/* Mobile input */}
      <div className="mb-2">
        <div className="flex items-center rounded-[10px] border border-[#D9D9D9] bg-white overflow-hidden">
          <div className="flex items-center px-2 h-9 bg-[#F7F7FA] border-r border-[#EBEBEB] shrink-0">
            <select
              aria-label="UAT mobile country code"
              title="UAT: continue using your registered 10-digit test mobile number"
              value={dialCode}
              onChange={(event) => setDialCode(event.target.value)}
              disabled={otpSent || sendOtpMutation.isPending}
              className="h-8 bg-transparent text-[12px] font-medium text-black cursor-pointer focus:outline-none"
            >
              <option value="+91">IN +91</option>
              <option value="+971">AE +971</option>
              <option value="+968">OM +968</option>
              <option value="+966">SA +966</option>
            </select>
          </div>
          <Input
            type="tel"
            placeholder="Enter mobile number"
            value={mobile}
            maxLength={10}
            onChange={(e) => {
              if (!/^[0-9]*$/.test(e.target.value)) return;
              setMobile(e.target.value); setMobileError(""); setError("");
            }}
            disabled={otpSent}
            className="h-9 border-0 bg-transparent text-black text-[16px] md:text-[16px] placeholder:text-[12px] placeholder:text-[#A6A4A4] focus-visible:ring-0 focus-visible:border-0"
          />
        </div>
        {mobileError && <p className="text-red-500 text-[11px] mt-0.5 font-medium">{mobileError}</p>}
      </div>

      {/* Send OTP / OTP verify */}
      {!otpSent ? (
        <button
          type="button"
          onClick={handleSendOtp}
          disabled={!validateMobile(mobile) || sendOtpMutation.isPending}
          className="w-full h-9 rounded-[10px] font-semibold text-[12px] text-white flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
          style={{
            background: "linear-gradient(180deg, #6E1F86 0%, #3A1458 100%)",
            boxShadow: "2px 4px 8px rgba(110, 31, 134, 0.3)",
          }}
        >
          {sendOtpMutation.isPending ? "Sending..." : "Send OTP"}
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
            onClick={handleOtpLogin}
            disabled={!validateOtp(otp) || loginWithOtpMutation.isPending}
            className="w-full h-10 rounded-[10px] font-semibold text-[12px] text-white flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
            style={{
              background: "linear-gradient(180deg, #6E1F86 0%, #3A1458 100%)",
              boxShadow: "2px 4px 8px rgba(110, 31, 134, 0.3)",
            }}
          >
            {loginWithOtpMutation.isPending ? "Verifying..." : "Verify"}
            {!loginWithOtpMutation.isPending && (
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="11" stroke="white" strokeWidth="2"/>
                <path d="M12 7V17M12 7L8 11M12 7L16 11" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>
          <p className="text-center text-[11px] text-[#4E4E4E]">
            Didn't Receive?{" "}
            <button type="button" onClick={handleSendOtp} className="font-semibold text-[#B5246F] underline">
              Resend OTP
            </button>
          </p>
        </div>
      )}

      {otpMsg && otpSent && <p className="text-emerald-600 text-[11px] mt-1 font-medium text-center">✓ {otpMsg}</p>}
    </DiwaliAuthShell>
  );
}
