import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Gift,
  Landmark,
  LockKeyhole,
  LoaderCircle,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  XCircle,
  WalletCards,
  Zap,
} from "lucide-react";
import CanvasText from "@/components/CanvasText";
import SabbpeLogo from "@/assets/banners/sabbpe_logo.jpeg";

type PaymentMethod = "upi" | "debit" | "credit" | "netbanking";
type SimulationStatus = "choose" | "processing" | "success" | "failure";

const digitsOnly = (value: string, limit: number) => value.replace(/\D/g, "").slice(0, limit);
const formatExpiry = (value: string) => {
  const digits = digitsOnly(value, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};
const formatCardInput = (value: string) => value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
const cardPreviewNumber = (value: string) => [0, 4, 8, 12].map((start) => {
  const entered = value.slice(start, start + 4);
  return entered.padEnd(4, "•");
}).join("   ");

const methods: { id: PaymentMethod; title: string; note: string; icon: typeof Smartphone }[] = [
  { id: "upi", title: "UPI", note: "Apps, ID or QR", icon: Smartphone },
  { id: "debit", title: "Debit card", note: "Visa · RuPay · Mastercard", icon: CreditCard },
  { id: "credit", title: "Credit card", note: "Pay with your credit line", icon: WalletCards },
  { id: "netbanking", title: "Net banking", note: "All major banks", icon: Landmark },
];

const upiApps = [
  { name: "Google Pay", logo: "googlepay", tone: "bg-[#E8F0FE] text-[#2872D8]" },
  { name: "PhonePe", logo: "phonepe", tone: "bg-[#F1E9FF] text-[#7137C8]" },
  { name: "Paytm", logo: "paytm", tone: "bg-[#E5F7FF] text-[#1485B8]" },
  { name: "BHIM", logo: "bhim", tone: "bg-[#FFF0E3] text-[#D56B26]" },
];

const banks = ["HDFC Bank", "State Bank of India", "ICICI Bank", "Axis Bank", "Kotak Mahindra", "IDFC FIRST"];

function BrandMark({ name }: { name: string }) {
  if (name === "googlepay") return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-6 w-6">
      <path fill="#4285F4" d="M43.61 20.08H42V20H24v8h11.3C33.65 32.66 29.23 36 24 36a12 12 0 1 1 7.96-20.96l5.66-5.66A19.9 19.9 0 0 0 24 4a20 20 0 1 0 19.61 16.08Z" />
      <path fill="#34A853" d="M5.15 14.69 11.73 19.5A12 12 0 0 1 31.96 15.04l5.66-5.66A19.96 19.96 0 0 0 5.15 14.69Z" />
      <path fill="#FBBC05" d="M4 24c0 3.52.92 6.83 2.53 9.7l6.8-5.2A11.94 11.94 0 0 1 12 24c0-1.58.3-3.08.85-4.5l-6.58-4.81A19.9 19.9 0 0 0 4 24Z" />
      <path fill="#EA4335" d="M24 44c5.27 0 10.03-2.02 13.61-5.33l-6.3-5.33A11.95 11.95 0 0 1 13.33 28.5l-6.8 5.2A19.98 19.98 0 0 0 24 44Z" />
    </svg>
  );
  if (name === "phonepe") return (
    <svg aria-hidden="true" viewBox="0 0 36 36" className="h-7 w-7">
      <circle cx="18" cy="18" r="17" fill="#5F259F" />
      <text x="18" y="24" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="16" fontWeight="700" fill="white">पे</text>
    </svg>
  );
  if (name === "paytm") return (
    <svg aria-hidden="true" viewBox="0 0 56 20" className="h-5 w-8">
      <text x="1" y="15" fontFamily="Arial,sans-serif" fontSize="14" fontWeight="700" letterSpacing="-0.8" fill="#002970">pay</text>
      <text x="24" y="15" fontFamily="Arial,sans-serif" fontSize="14" fontWeight="700" letterSpacing="-0.8" fill="#00BAF2">tm</text>
    </svg>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 50 24" className="h-5 w-8">
      <text x="0" y="17" fontFamily="Arial,sans-serif" fontSize="13" fontWeight="800" letterSpacing="-0.7" fill="#242126">BHIM</text>
      <path d="M34 6 39 12 34 18" fill="none" stroke="#F28C28" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M38 6 43 12 38 18" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M42 6 47 12 42 18" fill="none" stroke="#138808" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

function Field({ label, placeholder, value, onChange, type = "text", className = "", inputMode = "text", maxLength, autoComplete }: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
  inputMode?: "numeric" | "text";
  maxLength?: number;
  autoComplete?: string;
}) {
  return (
    <label className={`grid gap-2 text-[12px] font-semibold text-[#4D4860] ${className}`}>
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        inputMode={inputMode}
        maxLength={maxLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="h-12 w-full rounded-xl border border-[#E8E4F0] bg-white px-3.5 text-[14px] font-medium text-[#211B32] outline-none transition placeholder:text-[#A9A4B4] focus:border-[#8B5CF6] focus:ring-4 focus:ring-[#8B5CF6]/10"
      />
    </label>
  );
}

function PaymentResultPreview({ status, onStatusChange, onBack, method }: {
  status: SimulationStatus;
  onStatusChange: (status: SimulationStatus) => void;
  onBack: () => void;
  method: PaymentMethod;
}) {
  const config = {
    choose: {
      title: "Preview a payment result",
      detail: "Choose a demo state below to see the customer-facing payment screen.",
      tone: "text-[#7042C5] bg-[#F4EEFF]",
      icon: Sparkles,
    },
    processing: {
      title: "Payment is processing",
      detail: "We’re waiting for the payment provider to confirm this transaction.",
      tone: "text-[#5B68B8] bg-[#EEF0FF]",
      icon: LoaderCircle,
    },
    success: {
      title: "Payment successful",
      detail: "Your gift card is ready. A confirmation will be sent to the customer.",
      tone: "text-[#25815C] bg-[#E8F8F0]",
      icon: CheckCircle2,
    },
    failure: {
      title: "Payment could not be completed",
      detail: "No payment was taken. Try another payment method or try again.",
      tone: "text-[#C34E5C] bg-[#FFF0F1]",
      icon: XCircle,
    },
  }[status];
  const Icon = config.icon;
  const methodsLabel = methods.find((item) => item.id === method)?.title ?? "Payment";

  return (
    <main className="min-h-screen w-full bg-[#F7F5FA] px-4 py-6 text-[#201A2E] sm:px-7 sm:py-10">
      <div className="mx-auto max-w-[650px]">
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-[12px] font-bold text-[#70697F] hover:text-[#6335B8]">
          <ArrowLeft className="h-4 w-4" /> Back to checkout
        </button>
        <section className="overflow-hidden rounded-[28px] border border-[#EAE6F0] bg-white shadow-[0_24px_70px_-34px_rgba(47,31,76,0.3)]">
          <div className="bg-[#21172F] px-6 py-5 text-white sm:px-8">
            <div className="flex items-center gap-3">
              <img src={SabbpeLogo} alt="Sabbpe" className="h-9 w-[96px] rounded-lg bg-white object-contain px-1" />
              <div><p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-white/55">GIFT360</p><h1 className="mt-1 text-[18px] font-extrabold">Payment status preview</h1></div>
            </div>
          </div>
          <div className="px-5 py-8 sm:px-8 sm:py-10">
            <div className="mb-6 flex items-center justify-between rounded-2xl bg-[#FAF8FC] px-4 py-3">
              <div><p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#9A94A5]">PIZZAHUT E-GIFT CARD</p><p className="mt-1 text-[11px] font-semibold text-[#625B70]">Paid using {methodsLabel}</p></div>
              <CanvasText value="₹101.00" className="text-[17px] font-extrabold text-[#693BB9]" />
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={status} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }} className="flex min-h-[230px] flex-col items-center justify-center rounded-[24px] border border-[#F0EDF4] bg-white px-5 py-8 text-center">
                <motion.div
                  key={`${status}-icon`}
                  initial={status === "success" ? { scale: 0.35, rotate: -18, opacity: 0 } : status === "failure" ? { x: 0, opacity: 0 } : { scale: 0.85, opacity: 0 }}
                  animate={status === "success" ? { scale: [0.35, 1.13, 1], rotate: [-18, 5, 0], opacity: 1 } : status === "failure" ? { x: [0, -9, 8, -5, 3, 0], opacity: 1 } : { scale: 1, opacity: 1 }}
                  transition={status === "success" ? { duration: 0.55, ease: "easeOut" } : status === "failure" ? { duration: 0.48 } : { duration: 0.25 }}
                  className={`mb-4 grid h-[74px] w-[74px] place-items-center rounded-full ${config.tone}`}
                >
                  <Icon className={`h-9 w-9 ${status === "processing" ? "animate-spin" : ""}`} strokeWidth={2.2} />
                </motion.div>
                <h2 className="text-[21px] font-extrabold tracking-[-0.04em]">{config.title}</h2>
                <p className="mt-2 max-w-[42ch] text-[12px] leading-relaxed text-[#888293]">{config.detail}</p>
                {status === "success" && <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.2, duration: 0.35 }} className="mt-5 flex items-center gap-2 rounded-full bg-[#EFF9F3] px-3 py-1.5 text-[10px] font-bold text-[#368365]"><Check className="h-3.5 w-3.5" /> Confirmation ready · GFT-204810</motion.div>}
                {status === "failure" && <button type="button" onClick={() => onStatusChange("choose")} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FFF3F4] px-3 py-1.5 text-[10px] font-bold text-[#B84753]"><RotateCcw className="h-3.5 w-3.5" /> Try another result</button>}
              </motion.div>
            </AnimatePresence>
            <div className="mt-6">
              <p className="mb-2.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9A94A5]">Demo controls</p>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ["processing", "Processing"], ["success", "Success"], ["failure", "Failure"],
                ] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={status === value} onClick={() => onStatusChange(value)} className={`min-h-11 rounded-xl border px-2 text-[11px] font-extrabold transition ${status === value ? value === "success" ? "border-[#B8E3CB] bg-[#EAF8F0] text-[#277753]" : value === "failure" ? "border-[#F4C5C9] bg-[#FFF0F1] text-[#B84753]" : "border-[#C9C8F0] bg-[#F0F0FF] text-[#5B62AD]" : "border-[#EAE6F0] bg-white text-[#777083] hover:bg-[#FAF8FC]"}`}>{label}</button>
                ))}
              </div>
            </div>
            <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[9px] font-semibold text-[#9A94A5]"><ShieldCheck className="h-3.5 w-3.5 text-[#6DA986]" /> Simulation only. No payment request is sent.</p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function CheckoutDesign() {
  const [method, setMethod] = useState<PaymentMethod | null>(() => {
    const requested = new URLSearchParams(window.location.search).get("method");
    return requested === "upi" || requested === "debit" || requested === "credit" || requested === "netbanking"
      ? requested
      : null;
  });
  const [selectedApp, setSelectedApp] = useState("Google Pay");
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");
  const [bankQuery, setBankQuery] = useState("");
  const [upiId, setUpiId] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [previewMessage, setPreviewMessage] = useState("");
  const [showSimulator, setShowSimulator] = useState(false);
  const [simulationStatus, setSimulationStatus] = useState<SimulationStatus>("choose");

  const visibleBanks = useMemo(
    () => banks.filter((bank) => bank.toLowerCase().includes(bankQuery.toLowerCase())),
    [bankQuery],
  );

  const chooseMethod = (next: PaymentMethod) => {
    setMethod(next);
    setPreviewMessage("");
  };

  const continuePreview = () => {
    setPreviewMessage("");
    setSimulationStatus("choose");
    setShowSimulator(true);
  };

  if (showSimulator) {
    return <PaymentResultPreview
      status={simulationStatus}
      onStatusChange={setSimulationStatus}
      onBack={() => setShowSimulator(false)}
      method={method ?? "upi"}
    />;
  }

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#F7F5FA] text-[#201A2E]">
      <header className="border-b border-[#EDEAF1] bg-white">
        <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <img src={SabbpeLogo} alt="Sabbpe" className="h-10 w-[100px] object-contain" />
            <p className="border-l border-[#EAE6F0] pl-3 text-[9px] font-bold uppercase tracking-[0.14em] text-[#9892A4]">Gift360 checkout</p>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-[#EAE6F1] bg-[#FCFBFD] px-3.5 py-2 sm:flex">
            <LockKeyhole className="h-3.5 w-3.5 text-[#6E42C6]" />
            <span className="text-[11px] font-bold text-[#514A61]">Secure checkout</span>
          </div>
          <button type="button" className="flex items-center gap-1.5 text-[11px] font-bold text-[#756E83] transition hover:text-[#6436BF]">
            <CircleHelp className="h-4 w-4" />
            <span className="hidden sm:inline">Need help?</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-7 sm:pt-8 lg:px-10 lg:pt-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-5">
          <div>
            <a href="/cart" className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#80798E] transition hover:text-[#6436BF]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to cart
            </a>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9993A4]">
              <span>Checkout</span><ChevronRight className="h-3 w-3" /><span className="text-[#7343CE]">Payment</span>
            </div>
            <h1 className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.05em] text-[#211B32] sm:text-[34px]">
              One last step<span className="text-[#8B5CF6]">.</span>
            </h1>
            <p className="mt-1.5 max-w-[42ch] text-[13px] text-[#858091]">Pick your payment method and make this gift someone’s favourite.</p>
          </div>

          <div className="hidden items-center gap-0 md:flex" aria-label="Checkout progress">
            <div className="flex items-center gap-2 text-[#8B5CF6]">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#EEE7FF] text-[11px] font-extrabold">1</span>
              <span className="text-[11px] font-bold">Order</span>
            </div>
            <span className="mx-3 h-px w-8 bg-[#DCD2EF]" />
            <div className="flex items-center gap-2 text-[#5F35B2]">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#713BC7] text-[11px] font-extrabold text-white">2</span>
              <span className="text-[11px] font-extrabold">Payment</span>
            </div>
            <span className="mx-3 h-px w-8 bg-[#E4E0EA]" />
            <div className="flex items-center gap-2 text-[#A8A3B1]">
              <span className="grid h-7 w-7 place-items-center rounded-full border border-[#E4E0EA] text-[11px] font-bold">3</span>
              <span className="text-[11px] font-bold">Done</span>
            </div>
          </div>
        </div>

        <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-[#E7DDF7] bg-[#FBF9FF] px-3.5 py-3 text-[10px] font-semibold text-[#6B578B] sm:px-4">
          <Sparkles className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
          <span><strong className="font-extrabold text-[#573596]">Design preview.</strong> Payment actions are not connected; don’t enter real card details.</span>
        </div>

        <div className="min-w-0">
          <section className="w-full min-w-0 overflow-hidden rounded-[26px] border border-[#EAE6F0] bg-white shadow-[0_18px_55px_-34px_rgba(47,31,76,0.28)]">
            <div className="border-b border-[#F0EDF4] px-5 py-5 sm:px-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9A94A5]">PAYMENT METHOD</p>
                  <h2 className="mt-1 text-[18px] font-extrabold tracking-[-0.035em] sm:text-[20px]">Choose how to pay</h2>
                </div>
                <div className="hidden items-center gap-1.5 rounded-full bg-[#F5F0FF] px-2.5 py-1.5 text-[10px] font-extrabold text-[#6D3DBB] sm:flex">
                  <Sparkles className="h-3 w-3" /> Fast &amp; simple
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 min-w-0 md:grid-cols-[208px_minmax(0,1fr)]">
              <nav aria-label="Payment methods" className="flex w-full min-w-0 flex-col gap-2 border-b border-[#F0EDF4] p-3 md:overflow-visible md:border-b-0 md:border-r md:p-4">
                {methods.map(({ id, title, note, icon: Icon }) => {
                  const active = method === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-current={active ? "step" : undefined}
                      onClick={() => chooseMethod(id)}
                      className={`group flex min-h-[52px] w-full min-w-0 items-center gap-2 rounded-2xl border px-2.5 py-2 text-left transition sm:gap-2.5 sm:px-3 ${active
                        ? "border-[#D8C7FF] bg-[#F6F1FF] shadow-[inset_3px_0_0_#8151D1]"
                        : "border-[#EAE6F0] bg-white hover:border-[#D9C9F5] hover:bg-[#FCFBFD]"}`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${active ? "bg-[#713BC7] text-white shadow-[0_5px_12px_rgba(113,59,199,0.22)]" : "bg-[#F3F0F7] text-[#857C96] group-hover:text-[#6335B8]"}`}>
                        <Icon className="h-[17px] w-[17px]" strokeWidth={2.1} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-[11px] font-extrabold leading-tight sm:whitespace-nowrap sm:text-[12px] ${active ? "text-[#4C278D]" : "text-[#554E62]"}`}>{title}</span>
                        <span className="mt-0.5 hidden truncate text-[9px] font-medium text-[#9A94A5] sm:block">{note}</span>
                      </span>
                      <ChevronRight className={`h-4 w-4 shrink-0 ${active ? "text-[#7442C8]" : "text-[#A8A2B0]"}`} />
                    </button>
                  );
                })}
                <div className="mt-auto hidden rounded-2xl bg-[#FAF8FC] p-3.5 md:block">
                  <div className="flex items-center gap-2 text-[10px] font-extrabold text-[#5D5670]"><ShieldCheck className="h-4 w-4 text-[#6DA986]" /> Protected payment</div>
                  <p className="mt-2 text-[9px] leading-relaxed text-[#9A94A5]">Your payment details are handled through a secure payment flow.</p>
                </div>
              </nav>

              {method !== null && (
              <div className="min-h-[460px] min-w-0 p-5 sm:p-7 lg:p-8">
                {method === "upi" && (
                  <div className="animate-in fade-in duration-200">
                    <div className="flex items-start gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#EFE7FF] text-[#713BC7]"><Zap className="h-5 w-5 fill-current" /></div>
                      <div className="min-w-0">
                        <h3 className="text-[18px] font-extrabold tracking-[-0.035em]">UPI, made easy</h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#8B8596]">Choose an app or enter your UPI ID. You’ll approve the request in your UPI app.</p>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {upiApps.map((app) => {
                        const active = selectedApp === app.name;
                        return (
                          <button key={app.name} type="button" onClick={() => setSelectedApp(app.name)}
                            className={`relative flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 transition ${active ? "border-[#BCA0F4] bg-[#FBF9FF] ring-2 ring-[#8B5CF6]/10" : "border-[#EEEAF2] bg-white hover:border-[#D9C9F5]"}`}>
                            {active && <span className="absolute right-2 top-2 grid h-4 w-4 place-items-center rounded-full bg-[#743FC8] text-white"><Check className="h-2.5 w-2.5" /></span>}
                            <span className={`grid h-9 w-9 place-items-center rounded-xl ${app.tone}`}>
                              <BrandMark name={app.logo} />
                            </span>
                            <span className="text-[10px] font-bold text-[#4E475C]">{app.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="my-5 flex items-center gap-3 text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#A39DAD]">
                      <span className="h-px flex-1 bg-[#EEEAF2]" /> Or use your UPI ID <span className="h-px flex-1 bg-[#EEEAF2]" />
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <label className="flex h-12 flex-1 items-center gap-2.5 rounded-xl border border-[#E8E4F0] px-3.5 focus-within:border-[#8B5CF6] focus-within:ring-4 focus-within:ring-[#8B5CF6]/10">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#F2EDFA] text-[11px] font-extrabold text-[#7144BC]">@</span>
                        <input value={upiId} onChange={(event) => setUpiId(event.target.value)} placeholder="yourname@bank" className="h-full min-w-0 flex-1 bg-transparent text-[13px] font-medium outline-none placeholder:text-[#A9A4B4]" />
                        <span className="hidden text-[9px] font-bold text-[#AAA5B2] sm:inline">UPI ID</span>
                      </label>
                      <button type="button" onClick={continuePreview} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F5F1FA] px-4 text-[11px] font-extrabold text-[#5F35AB] transition hover:bg-[#EEE6FA]">
                        Pay by UPI ID <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button type="button" onClick={continuePreview} className="mt-4 flex w-full items-center justify-between rounded-2xl border border-dashed border-[#D9C9F5] bg-[#FCFAFF] px-4 py-3 text-left transition hover:border-[#9E77E0] hover:bg-[#F8F3FF]">
                      <span className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-[#7445C1] shadow-sm"><QrCode className="h-[17px] w-[17px]" /></span><span><span className="block text-[11px] font-extrabold text-[#4E347C]">Pay with QR</span><span className="mt-0.5 block text-[9px] font-medium text-[#9992A5]">Scan from any UPI app</span></span></span>
                      <ChevronRight className="h-4 w-4 text-[#9272C9]" />
                    </button>
                  </div>
                )}

                {(method === "debit" || method === "credit") && (
                  <div className="animate-in fade-in duration-200">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#9A94A5]">{method === "debit" ? "DEBIT · CARD PAYMENT" : "CREDIT · CARD PAYMENT"}</p>
                        <h3 className="mt-1 text-[18px] font-extrabold tracking-[-0.035em]">{method === "debit" ? "Debit card details" : "Credit card details"}</h3>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${method === "debit" ? "bg-[#EFF7F4] text-[#438A72]" : "bg-[#F2ECFF] text-[#7040C2]"}`}>
                        {method === "debit" ? "DEBIT" : "CREDIT"}
                      </span>
                    </div>

                    <div className={`relative mt-5 h-[154px] overflow-hidden rounded-[20px] p-5 text-white shadow-[0_16px_28px_-18px_rgba(35,23,63,0.65)] ${method === "debit" ? "bg-[linear-gradient(125deg,#352A4E_0%,#544478_50%,#9273C9_100%)]" : "bg-[linear-gradient(125deg,#19132A_0%,#34224F_52%,#7343B9_100%)]"}`}>
                      <div className="absolute -right-8 -top-16 h-48 w-48 rounded-full border border-white/10" />
                      <div className="absolute -right-2 -top-10 h-36 w-36 rounded-full border border-white/10" />
                      <div className="relative flex items-start justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/70">SABBPE</span>
                        <span className="grid h-8 w-10 place-items-center rounded-md bg-white/15"><span className="h-4 w-6 rounded border border-white/65" /></span>
                      </div>
                      <p className="relative mt-8 whitespace-nowrap font-mono text-[14px] tracking-[0.12em] text-white/90">{cardPreviewNumber(cardNumber)}</p>
                      <div className="relative mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2">
                        <span className="truncate text-[8px] font-bold uppercase tracking-[0.14em] text-white/65">{cardName || "CARDHOLDER NAME"}</span>
                        <span className="text-[8px] font-bold text-white/70">{expiry || "MM/YY"}</span>
                        <span aria-label="Masked CVV" className="min-w-[20px] text-right font-mono text-[9px] font-bold tracking-[0.1em] text-white/80">{cvv ? "*".repeat(cvv.length) : "***"}</span>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3.5">
                      <Field label="Card number · 16 digits" placeholder="0000  0000  0000  0000" value={formatCardInput(cardNumber)} onChange={(value) => setCardNumber(digitsOnly(value, 16))} inputMode="numeric" maxLength={19} autoComplete="cc-number" />
                      <Field label="Name on card" placeholder="As printed on your card" value={cardName} onChange={setCardName} autoComplete="cc-name" />
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Expiry date" placeholder="MM / YY" value={expiry} onChange={(value) => setExpiry(formatExpiry(value))} inputMode="numeric" maxLength={5} autoComplete="cc-exp" />
                        <Field label="CVV" placeholder="•••" value={cvv} onChange={(value) => setCvv(digitsOnly(value, 3))} type="password" inputMode="numeric" maxLength={3} autoComplete="cc-csc" />
                      </div>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-[9px] font-medium text-[#9690A0]"><LockKeyhole className="h-3 w-3 text-[#6DA986]" /> Card details are only a visual preview in this design.</p>
                  </div>
                )}

                {method === "netbanking" && (
                  <div className="animate-in fade-in duration-200">
                    <div className="flex items-start gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#E9F4F1] text-[#4B927D]"><Landmark className="h-5 w-5" /></div>
                      <div>
                        <h3 className="text-[18px] font-extrabold tracking-[-0.035em]">Net banking</h3>
                        <p className="mt-1 text-[11px] text-[#8B8596]">Select your bank to continue to its secure sign-in.</p>
                      </div>
                    </div>
                    <label className="mt-6 flex h-11 items-center gap-2.5 rounded-xl border border-[#E8E4F0] px-3.5 focus-within:border-[#8B5CF6] focus-within:ring-4 focus-within:ring-[#8B5CF6]/10">
                      <span className="text-[#9B95A6]">⌕</span>
                      <input value={bankQuery} onChange={(event) => setBankQuery(event.target.value)} placeholder="Search your bank" className="h-full min-w-0 flex-1 bg-transparent text-[12px] font-medium outline-none placeholder:text-[#A9A4B4]" />
                    </label>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {visibleBanks.map((bank, index) => {
                        const active = selectedBank === bank;
                        return (
                          <button key={bank} type="button" onClick={() => setSelectedBank(bank)} className={`flex min-h-[70px] flex-col items-start justify-between rounded-xl border p-3 text-left transition ${active ? "border-[#B99BEF] bg-[#F8F4FF] ring-2 ring-[#8B5CF6]/10" : "border-[#EEEAF2] bg-white hover:border-[#D6C5F0]"}`}>
                            <span className={`grid h-7 w-7 place-items-center rounded-lg text-[9px] font-extrabold ${index % 3 === 0 ? "bg-[#E9EFFC] text-[#4267A8]" : index % 3 === 1 ? "bg-[#F8EAF0] text-[#AE5878]" : "bg-[#E7F5F0] text-[#4F927A]"}`}>{bank.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span>
                            <span className="mt-2 flex w-full items-center justify-between gap-1 text-[9px] font-extrabold text-[#514A61]">{bank}{active && <Check className="h-3 w-3 shrink-0 text-[#713BC7]" />}</span>
                          </button>
                        );
                      })}
                    </div>
                    {visibleBanks.length === 0 && <p className="mt-4 rounded-xl bg-[#FAF8FC] p-4 text-center text-[11px] font-medium text-[#8B8596]">No banks found. Try another search.</p>}
                    <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#F7F9FC] p-3 text-[9px] leading-relaxed text-[#858091]"><BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#628F7C]" /> You’ll be redirected to your bank to authorise this payment.</div>
                  </div>
                )}

                {previewMessage && <p role="status" className="mt-4 rounded-xl border border-[#E9DBFF] bg-[#F8F3FF] px-3 py-2.5 text-[10px] font-semibold text-[#6236AD]">{previewMessage}</p>}

                <div className="mt-6 border-t border-[#F0EDF4] pt-4">
                  <button type="button" onClick={continuePreview} className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#713BC7] px-4 text-[12px] font-extrabold text-white shadow-[0_10px_18px_-10px_rgba(95,52,176,0.75)] transition hover:bg-[#6330B9] active:scale-[0.99]">
                    {method === "upi" ? `Continue with ${selectedApp}` : method === "netbanking" ? `Continue to ${selectedBank}` : method === "debit" ? "Continue with debit card" : "Continue with credit card"}
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </button>
                  <p className="mt-2.5 text-center text-[9px] font-medium text-[#A29CAB]">By continuing, you agree to the payment provider’s terms.</p>
                </div>
              </div>
              )}
            </div>
          </section>

        </div>

        <footer className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE6F0] pt-4 text-[9px] font-medium text-[#A19BAA]">
          <span>© Sabbpe · Gift360</span>
          <div className="flex items-center gap-4"><a href="#privacy" className="hover:text-[#6840B3]">Privacy</a><a href="#terms" className="hover:text-[#6840B3]">Terms</a><span className="flex items-center gap-1.5"><LockKeyhole className="h-3 w-3" /> Secure payment page</span></div>
        </footer>
      </div>
    </main>
  );
}
