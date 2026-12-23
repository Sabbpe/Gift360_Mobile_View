// components/PayUsingSheet.tsx
// Full-screen "Pay using" chooser:
//   UPI apps (static per-app schemes on every platform) + QR -> Juspay intent
//   NetBanking / Debit / Credit                              -> Easebuzz
// Every row shows the platform fee from the DB fee table. The client never
// marks a payment as successful: the ProcessingModal only mirrors the backend.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, CreditCard, Loader2, QrCode, Smartphone, X } from "lucide-react";
import { useUpiIntentPayment } from "@/hooks/useUpiIntentPayment";
import { useInstalledUpiApps } from "@/hooks/useInstalledUpiApps";
import { computeMethodFee, computePayableWithFee } from "@/hooks/usePaymentMethodFees";
import type { PaymentMethodFee } from "@/api/brandsApi";
import { IOS_UPI_APPS, type IosUpiApp } from "@/lib/iosUpiApps";
import { isIOS, launchUrl, resolveUpiUrl } from "@/lib/upiIntent";
import { isNativeIos } from "@/lib/ios";
import { isUpiPaymentMethod } from "@/lib/paymentModes";
import { openUpiUrlNative } from "@/plugins/upi";
import UpiQrCode from "@/components/UpiQrCode";
import PaymentProcessingModal from "@/components/PaymentProcessingModal";
import CardTypeSheet from "@/components/CardTypeSheet";
import InlineCardCheckout from "@/components/InlineCardCheckout";
import CardPaymentStatus from "@/components/CardPaymentStatus";
import { redirectCardPayment } from "@/lib/cardPaymentReturn";
import { Input } from "@/components/ui/input";
import CanvasText from "@/components/CanvasText";

export type PaymentPreference =
  | { kind: "app"; app: IosUpiApp }
  | { kind: "qr" | "other" }
  | { kind: "gateway"; code: string };

export type ValidatedPayment = { orderNumber: string; preference?: PaymentPreference };

const preferenceTitle = "Choose how to pay the balance after SuperCoin redemption";

export function preferenceLabel(choice: PaymentPreference, methods: PaymentMethodFee[]) {
  switch (choice.kind) {
    case "app": return choice.app.label;
    case "other": return "UPI";
    case "qr": return "UPI QR";
    case "gateway": return methods.find(m => m.code.trim().toUpperCase() === choice.code)?.label ?? choice.code;
  }
}

interface PayUsingSheetProps {
  onPrefer?: (choice: PaymentPreference) => void;
  autoStart?: PaymentPreference;
  open: boolean;
  orderNumber: string;
  /** Cash payable before the method fee (used for every fee row). */
  cashAmount: number;
  methods: PaymentMethodFee[];
  amountLabel?: string;
  onClose: () => void;
  /** Leave a still-pending payment and open My Orders for status/reconciliation. */
  onLeavePending: (orderNumber: string) => void;
  onPaid: (orderNumber: string) => void;
  onTampered?: (orderNumber: string) => void;
  /** NetBanking / Debit / Credit -> Easebuzz (UPI is never sent there). */
  onCardMethod: (code: string, inline?: (url: URL | null, hostedUrl?: string) => void) => void;
  showOtherMethods?: boolean;
  restoredCardPayment?: boolean;
  cardMethodCode?: string;
  lockCardMethod?: boolean;
}

const money = (value: number): string => `₹${value.toFixed(2)}`;

const APP_ACCENT: Record<string, string> = {
  Gpay: "bg-[#E8F0FE] text-[#1A73E8]",
  PhonePe: "bg-[#EFE7FF] text-[#5F259F]",
  Paytm: "bg-[#E6F6FF] text-[#00A5EC]",
  Cred: "bg-[#F1F1F4] text-[#111827]",
  BHIM: "bg-[#FFF1E6] text-[#F58220]",
};

export default function PayUsingSheet({
  open,
  orderNumber,
  cashAmount,
  methods,
  amountLabel,
  onClose,
  onLeavePending,
  onPaid,
  onTampered,
  onCardMethod,
  showOtherMethods,
  restoredCardPayment = false,
  cardMethodCode,
  lockCardMethod,
  onPrefer,
  autoStart,
}: PayUsingSheetProps) {
  const nativeIos = isNativeIos();
  const installed = useInstalledUpiApps({ enabled: nativeIos });
  const { phase, error, start, checkNow, stop, startedAt } = useUpiIntentPayment({
    orderNumber,
    autoOpen: false,
    onTampered,
  });

  const [processingOpen, setProcessingOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState(false);
  const [checking, setChecking] = useState(false);
  const [qrValue, setQrValue] = useState<string | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [cardTypeOpen, setCardTypeOpen] = useState(false);
  const [cardStatusOpen, setCardStatusOpen] = useState(restoredCardPayment);
  const [cardLaunching, setCardLaunching] = useState(false);
  const [cardLaunchError, setCardLaunchError] = useState("");
  const [cardCheckout, setCardCheckout] = useState<{ code: string; url?: URL | null; hostedUrl?: string }>();
  const previewSetting = import.meta.env.VITE_CARD_ENTRY_PREVIEW;
  const cardPreview = previewSetting === undefined ? import.meta.env.DEV : previewSetting === "true";

  const upiMethod = methods.find((m) => isUpiPaymentMethod(m.code));
  const upiFee = upiMethod ? computeMethodFee(upiMethod, cashAmount) : null;
  const locked = !!autoStart || !!(restoredCardPayment && lockCardMethod);
  const gatewayCode = autoStart?.kind === "gateway" ? autoStart.code : cardMethodCode;
  const canSwitch = showOtherMethods && !locked;
  const cardMethods = useMemo(
    () => methods.filter((m) => !isUpiPaymentMethod(m.code) &&
      (!locked || m.code.trim().toUpperCase() === gatewayCode)),
    [methods, locked, gatewayCode]
  );
  const apps: IosUpiApp[] = autoStart?.kind === "app" ? [autoStart.app]
    : nativeIos ? installed.apps : [...IOS_UPI_APPS];
  const lockedLabel = autoStart ? preferenceLabel(autoStart, methods) : cardMethods[0]?.label;

  useEffect(() => {
    if (!open) {
      stop();
      setProcessingOpen(false);
      setPendingPrompt(false);
      setQrValue(null);
      setLaunchError(null);
      setCardTypeOpen(false);
      setCardCheckout(undefined);
    }
  }, [open, stop]);

  const beginIntent = useCallback(async () => {
    if (cardCheckout) return null;
    setLaunchError(null);
    const response = await start();
    if (!response?.deeplink) {
      setLaunchError("We will be back Shortly");
      return null;
    }
    setQrValue(null);
    setProcessingOpen(true);
    setPendingPrompt(false);
    return response;
  }, [start, cardCheckout]);

  const handleApp = async (app: IosUpiApp) => {
    if (onPrefer) return onPrefer({ kind: "app", app });
    setQrValue(null);
    const response = await beginIntent();
    if (!response) return;
    const url = resolveUpiUrl(response.deeplink, response.hostUrlsForIOS, app.key, isIOS());
    if (!url) {
      setLaunchError(locked ? `Couldn't open ${app.label}. Please retry.` : `We couldn't build a ${app.label} link. Scan the QR code instead.`);
      setProcessingOpen(false);
      return;
    }
    if (nativeIos) {
      const opened = await openUpiUrlNative(url);
      if (!opened) {
        setLaunchError(locked ? `Couldn't open ${app.label}. Please retry.` : `Couldn't open ${app.label}. Try another app or scan the QR code.`);
        setProcessingOpen(false);
      }
    } else {
      launchUrl(url);
    }
  };

  const handleQr = async () => {
    if (onPrefer) return onPrefer({ kind: "qr" });
    const response = await beginIntent();
    if (!response) return;
    setQrValue(response.deeplink);
  };

  const handleOtherApps = async () => {
    if (isIOS()) return;
    if (onPrefer) return onPrefer({ kind: "other" });
    setQrValue(null);
    const response = await beginIntent();
    if (!response) return;
    launchUrl(response.deeplink);
  };

  const handleCheck = async () => {
    setChecking(true);
    try {
      await checkNow();
    } finally {
      setChecking(false);
    }
  };

  const handleRequestClose = async () => {
    setChecking(true);
    try {
      const status = await checkNow();
      const normalized = status?.status?.toUpperCase();
      setPendingPrompt(!normalized || normalized === "PENDING");
    } finally {
      setChecking(false);
    }
  };

  const handleLeave = () => {
    setPendingPrompt(false);
    setProcessingOpen(false);
    stop();
    onLeavePending(orderNumber);
  };

  const handleViewOrders = () => {
    setProcessingOpen(false);
    onPaid(orderNumber);
  };

  const handleFallback = () => {
    if (!canSwitch) return;
    setProcessingOpen(false);
    setCardTypeOpen(true);
  };

  const handleCardTypeSelect = (selectedCode: string) => {
    if (cardCheckout) return;
    setCardTypeOpen(false);
    const code = selectedCode.trim().toUpperCase();
    if (locked && code !== gatewayCode) return;
    if (onPrefer) return onPrefer({ kind: "gateway", code });
    if (code === "DC" || code === "CC") {
      setCardLaunchError("");
      setCardCheckout({ code });
      if (!cardPreview) {
        onCardMethod(code, (url, hostedUrl) => setCardCheckout(current =>
          current?.code === code ? { code, url, hostedUrl } : current));
      }
      return;
    }
    onCardMethod(code);
  };

  const launchHostedCard = (code: string, existingHostedUrl?: string) => {
    if (cardLaunching) return;
    setCardLaunchError("");
    setCardLaunching(true);
    const openHostedUrl = (hostedUrl?: string) => {
      setCardLaunching(false);
      try {
        if (!hostedUrl) throw new Error("Unavailable checkout");
        redirectCardPayment(hostedUrl, { orderNumber, cashAmount, methods, amountLabel, cardMethodCode: code,
          ...(locked ? { lockCardMethod: true } : {}) });
      } catch {
        setCardLaunchError("Secure card checkout could not open. Please try again.");
      }
    };
    if (existingHostedUrl) openHostedUrl(existingHostedUrl);
    else onCardMethod(code, (_inlineUrl, hostedUrl) => openHostedUrl(hostedUrl));
  };

  // Only a validated order can resume a choice. Claim it before starting any
  // async work so rerenders and StrictMode cannot launch it a second time.
  const launched = useRef<string | null>(null);
  const [resuming, setResuming] = useState(false);
  useLayoutEffect(() => {
    if (!open) {
      launched.current = null;
      setResuming(false);
      return;
    }
    if (!autoStart || onPrefer || !orderNumber || launched.current === orderNumber) return;
    launched.current = orderNumber;
    if (autoStart.kind === "gateway") {
      handleCardTypeSelect(autoStart.code);
      return;
    }
    setResuming(true);
    const request = autoStart.kind === "app" ? handleApp(autoStart.app)
      : autoStart.kind === "qr" ? handleQr() : handleOtherApps();
    void request.catch(() => setLaunchError("Could not open UPI. Please try again."))
      .finally(() => setResuming(false));
  }, [open, orderNumber, autoStart, onPrefer, handleApp, handleQr, handleOtherApps, handleCardTypeSelect]);

  if (!open) return null;
  if (resuming) return (
    <div role="status" className="fixed inset-0 z-[300] flex items-center justify-center gap-2 bg-white/95">
      <Loader2 className="h-5 w-5 animate-spin" /> Starting payment…
    </div>
  );

  const pageClose = () => {
    stop();
    onClose();
  };

  const total = (fee: number | null) =>
    fee == null ? null : money(computePayableWithFee(cashAmount, fee));

  return (
    <>
      <div className="fixed inset-0 z-[300] flex items-end justify-center">
        <button
          type="button"
          aria-label="Close"
          className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          onClick={pageClose}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={onPrefer ? preferenceTitle : "Pay using"}
          className="relative max-h-[92vh] w-[min(100%,480px)] overflow-y-auto rounded-t-[26px] bg-white shadow-[0_-16px_48px_rgba(33,24,74,0.22)] animate-[slide-up-sheet_0.3s_ease-out]"
        >
          <div className="relative bg-[linear-gradient(135deg,#9747FF_0%,#7C3AED_45%,#5B2B99_100%)] px-5 pb-5 pt-4 text-white">
            <button
              type="button"
              onClick={pageClose}
              aria-label="Close"
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/15 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
              {onPrefer ? "SuperCoins + Cash" : locked ? lockedLabel : "Pay using"}
            </p>
            <h2 className="mt-0.5 text-[19px] font-bold leading-tight">
              {onPrefer ? preferenceTitle : (
                <CanvasText value={amountLabel ?? money(cashAmount)} />
              )}
            </h2>
            <p className="mt-1 text-[11px] font-medium text-white/85">
              {onPrefer
            ? <>Choose now. After OTP verification, payment starts automatically for{" "}
              <CanvasText value={money(cashAmount)} /> plus the method fee and GST.</>
                : locked ? `Order ${orderNumber}` : `Platform fee is added per method. Order ${orderNumber}`}
            </p>
          </div>

          <div className="space-y-5 px-5 pb-7 pt-5">
            {launchError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                {launchError}
              </p>
            )}

            {(!locked || (autoStart && autoStart.kind !== "gateway")) && (
            <fieldset disabled={cardStatusOpen} className="min-w-0">
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-bold uppercase tracking-wide text-[#6B7280]">{locked ? "UPI" : "UPI apps"}</p>
                {upiFee != null && (
                  <p className="text-[11px] font-semibold text-[#7C3AED]">
                    UPI fee <CanvasText value={money(upiFee)} /> + GST
                  </p>
                )}
              </div>

              {(!locked || autoStart?.kind === "app") && (!locked && nativeIos && installed.status === "detecting" ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-[#E2D9FF] py-4 text-[12px] font-semibold text-[#5B2B99]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Detecting UPI apps on this iPhone…
                </div>
              ) : apps.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {apps.map((app) => (
                    <button
                      key={app.key}
                      type="button"
                      onClick={() => void handleApp(app)}
                      className="flex items-center gap-2 rounded-2xl border border-[#E2D9FF] bg-white px-3 py-2.5 text-left shadow-sm active:scale-[0.98]"
                    >
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${
                          APP_ACCENT[app.key] ?? "bg-[#F7F2FF] text-[#5B2B99]"
                        }`}
                      >
                        {app.label.slice(0, 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-bold text-[#3B1E78]">
                          {app.label}
                        </span>
                        <span className="block text-[10px] font-semibold text-gray-500">
                          {total(upiFee) != null
                            ? <CanvasText value={total(upiFee)!} />
                            : "Fee at checkout"}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium leading-snug text-amber-800">
                  {installed.status === "error"
                    ? "We couldn't check which UPI apps are installed. Scan the QR below or pay by card."
                    : "No UPI app was found on this iPhone. Scan the QR below or pay by card."}
                </p>
              ))}

              {!isIOS() && (!locked || autoStart?.kind === "other") && (
                <button
                  type="button"
                  onClick={() => void handleOtherApps()}
                  className="flex w-full items-center justify-between rounded-xl border border-dashed border-[#D9CBFF] px-3 py-2.5 text-[12px] font-bold text-[#5B2B99] active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2">
                    <Smartphone className="h-4 w-4" />
                    Other UPI apps
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}

              {(!locked || autoStart?.kind === "qr") && (
              <button
                type="button"
                onClick={() => void handleQr()}
                className="flex w-full items-center justify-between rounded-xl border border-[#E2D9FF] bg-[#F7F2FF] px-3 py-2.5 text-[12px] font-bold text-[#5B2B99] active:scale-[0.99]"
              >
                <span className="flex items-center gap-2">
                  <QrCode className="h-4 w-4" />
                  Pay using QR
                </span>
                <span className="text-[11px] font-semibold text-[#7C3AED]">
                  {total(upiFee) != null ? <CanvasText value={total(upiFee)!} /> : "Scan"}
                </span>
              </button>

              )}
              {qrValue && !processingOpen && (
                <div className="flex justify-center pt-1">
                  <UpiQrCode value={qrValue} />
                </div>
              )}
            </section>
            </fieldset>
            )}

            {cardMethods.length > 0 && (
              <section className="space-y-2">
                <p className="text-[12px] font-bold uppercase tracking-wide text-[#6B7280]">
                  {locked ? "Selected method" : "Cards & NetBanking"}
                </p>
                {cardMethods.map((method) => {
                  const fee = computeMethodFee(method, cashAmount);
                  const code = method.code.trim().toUpperCase();
                  const statusForCard = cardStatusOpen && code ===
                    (cardCheckout?.code ?? cardMethodCode ?? cardMethods[0]?.code.trim().toUpperCase());
                  return (
                    <div key={method.code} className={statusForCard
                      ? "overflow-hidden rounded-2xl border border-violet-300 bg-white shadow-sm"
                      : "grid gap-2"}>
                    <button
                      type="button"
                      disabled={!!cardCheckout || cardStatusOpen}
                      aria-expanded={code === "DC" || code === "CC" ? statusForCard || cardCheckout?.code === code : undefined}
                      onClick={() => handleCardTypeSelect(method.code)}
                      className={`flex w-full items-center gap-3 px-3 py-3 text-left ${statusForCard
                        ? "bg-violet-50"
                        : "rounded-2xl border border-[#E2D9FF] bg-white shadow-sm active:scale-[0.99]"}`}
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F7F2FF] text-[#5B2B99]">
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-bold text-[#3B1E78]">
                          {method.label}
                        </span>
                        <span className="block text-[10px] font-semibold text-gray-500">
                          Fee <CanvasText value={money(fee)} /> + GST
                        </span>
                      </span>
                      <span className="text-right text-[12px] font-extrabold text-[#5B2B99]">
                        <CanvasText value={total(fee)!} />
                      </span>
                    </button>
                    {statusForCard ? (
                      <CardPaymentStatus orderNumber={orderNumber} onFailed={pageClose} onViewOrders={handleLeave} />
                    ) : cardCheckout?.code === code && (
                      <div className="grid gap-2 rounded-2xl border border-violet-200 bg-violet-50 p-3">
                        <div className="flex items-center justify-between text-xs text-violet-900">
                          <span className="font-semibold">Enter card details</span>
                          {!locked && (cardPreview || cardCheckout.url !== undefined) && <button type="button" className="underline"
                            onClick={() => setCardCheckout(undefined)}>Change method</button>}
                        </div>
                        {cardPreview ? (
                          <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3 text-xs text-[#3B1E78]">
                            <p className="col-span-2 text-violet-800">Preview · test data only</p>
                            <label className="grid gap-1 font-medium">Card number
                              <Input autoComplete="off" inputMode="numeric" maxLength={23} placeholder="0000 0000 0000 0000"
                                className="h-10 rounded-xl border-violet-200 bg-white" />
                            </label>
                            <label className="grid gap-1 font-medium">Expiry
                              <Input autoComplete="off" inputMode="numeric" maxLength={5} placeholder="MM/YY"
                                onChange={event => {
                                  const input = event.currentTarget;
                                  const deleting = (event.nativeEvent as InputEvent).inputType?.startsWith("delete");
                                  const digits = input.value.replace(/\D/g, "").slice(0, 4);
                                  const padded = /^[2-9]/.test(digits) || /^[1-9]\//.test(input.value)
                                    ? `0${digits}`.slice(0, 4) : digits;
                                  input.value = padded.length > 2 || (padded.length === 2 && !deleting)
                                    ? `${padded.slice(0, 2)}/${padded.slice(2)}` : padded;
                                }}
                                onBlur={event => {
                                  const input = event.currentTarget;
                                  if (/^[1-9]$/.test(input.value)) input.value = `0${input.value}/`;
                                }}
                                className="h-10 rounded-xl border-violet-200 bg-white" />
                            </label>
                            <label className="grid gap-1 font-medium">Cardholder name
                              <Input autoComplete="off" maxLength={80} placeholder="Name on card"
                                onChange={event => { event.currentTarget.value = event.currentTarget.value.toUpperCase(); }}
                                className="h-10 rounded-xl border-violet-200 bg-white" />
                            </label>
                            <label className="grid gap-1 font-medium">CVV
                              <Input autoComplete="off" type="password" inputMode="numeric" maxLength={4} placeholder="•••"
                                onChange={event => {
                                  event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, 4);
                                }}
                                className="h-10 rounded-xl border-violet-200 bg-white" />
                            </label>
                            <button type="button" disabled={cardLaunching} aria-label={`Pay ${total(fee) ?? ""}`} className="col-span-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                              onClick={() => launchHostedCard(code)}>Pay{" "}<CanvasText value={total(fee) ?? ""} /></button>
                            {cardLaunchError && <p role="alert" className="col-span-2 text-red-800">{cardLaunchError}</p>}
                          </div>
                        ) : cardCheckout.url ? <InlineCardCheckout url={cardCheckout.url}
                          onComplete={() => {
                            setCardStatusOpen(true);
                          }} /> : cardCheckout.hostedUrl ? (
                            <div>
                              <button type="button" disabled={cardLaunching} aria-label={`Pay ${total(fee) ?? ""}`}
                                className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
                                onClick={() => launchHostedCard(code, cardCheckout.hostedUrl)}>Pay{" "}<CanvasText value={total(fee) ?? ""} /></button>
                              {cardLaunchError && <p role="alert" className="mt-2 text-sm text-red-800">{cardLaunchError}</p>}
                            </div>
                          ) : cardCheckout.url === null
                          ? <p role="alert" className="text-sm text-red-800">Card checkout is unavailable.</p>
                          : <p role="status" className="text-sm text-violet-900">Opening secure card checkout…</p>}
                      </div>
                    )}
                    </div>
                  );
                })}
              </section>
            )}

            {canSwitch && !cardStatusOpen && (
              <button
                type="button"
                disabled={!!cardCheckout}
                onClick={() => setCardTypeOpen(true)}
                className="w-full rounded-xl border border-[#E2D9FF] bg-[#F7F2FF] py-2.5 text-[12px] font-bold text-[#5B2B99] active:scale-95"
              >
                Pay with NetBanking / Debit / Credit card instead
              </button>
            )}

            {!locked && <p className="text-center text-[10px] leading-snug text-gray-400">
              UPI is processed by our UPI gateway. Cards / NetBanking are processed by Easebuzz.
            </p>}
          </div>
        </div>
      </div>

      <PaymentProcessingModal
        open={processingOpen}
        phase={phase}
        error={error}
        startedAt={startedAt}
        amountLabel={locked ? `${lockedLabel} · ${amountLabel ?? money(cashAmount)}` : amountLabel ?? money(cashAmount)}
        qrValue={qrValue}
        pendingPrompt={pendingPrompt}
        checking={checking}
        onCheckStatus={() => void handleCheck()}
        onKeepWaiting={() => setPendingPrompt(false)}
        onLeave={handleLeave}
        onViewOrders={handleViewOrders}
        onOtherMethods={canSwitch ? handleFallback : undefined}
        onRequestClose={() => void handleRequestClose()}
      />

      <CardTypeSheet
        open={cardTypeOpen && !locked}
        methods={cardMethods}
        cashAmount={cashAmount}
        onClose={() => setCardTypeOpen(false)}
        onSelect={handleCardTypeSelect}
      />
    </>
  );
}
