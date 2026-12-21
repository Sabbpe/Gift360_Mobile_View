import { useEffect, useState, type ReactNode } from "react";
import { fetchOrderDetails } from "@/api/orderApi";
import { useRef } from "react";
import { ArrowRight, Check, CreditCard, Loader2, X } from "lucide-react";
import type { RecoveredCard } from "@/lib/cardPaymentReturn";
import { decrypt } from "@/utils/encryption";
import { clearCardPaymentReturn, readCardPaymentReturn } from "@/lib/cardPaymentReturn";

export function CardPaymentReturn({ fallback, onReturn }: {
  fallback: ReactNode;
  onReturn: (checkout: NonNullable<ReturnType<typeof readCardPaymentReturn>>) => void;
}) {
  const [checkout] = useState(readCardPaymentReturn);
  const [checking, setChecking] = useState(Boolean(checkout));

  useEffect(() => {
    if (!checkout) return;
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const token = (params.get("txnid") ?? params.get("txnId") ?? "").trim().replace(/ /g, "+");
    void (async () => {
      try {
        const reference = token ? await decrypt(token) : "";
        if (!active) return;
        if (reference?.includes("|") && reference.split("|")[0]?.trim() === checkout.orderNumber) {
          clearCardPaymentReturn();
          onReturn(checkout);
          return;
        }
      } catch {
        // The existing result page handles unmatched gateway returns.
      }
      if (active) setChecking(false);
    })();
    return () => { active = false; };
  }, [checkout, onReturn]);

  return checking ? <p role="status" className="p-6 text-center text-violet-800">Restoring your checkout…</p> : fallback;
}

// An external return may have no original sheet or fee quote. Show only the
// selected card and the same server-verified status as the inline checkout.
export function RecoveredCardPanel({ card, onClose, onViewOrders }: {
  card: RecoveredCard;
  onClose: () => void;
  onViewOrders: () => void;
}) {
  const label = card.code === "DC" ? "Debit Card" : "Credit Card";
  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/45 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-label={label}
        className="w-[min(100%,480px)] rounded-t-[26px] bg-white p-5 pb-8">
        <div className="mb-3 flex items-center justify-between text-sm font-semibold text-violet-950">
          Order {card.orderNumber}
          <button type="button" aria-label="Close" onClick={onClose} className="p-2"><X size={18} /></button>
        </div>
        <div className="overflow-hidden rounded-2xl border border-violet-300">
          <div className="flex items-center gap-3 bg-violet-50 p-3 text-sm font-bold text-violet-950">
            <CreditCard size={20} /> {label}
          </div>
          <CardPaymentStatus orderNumber={card.orderNumber} onFailed={onClose} onViewOrders={onViewOrders} />
        </div>
      </section>
    </div>
  );
}

export default function CardPaymentStatus({ orderNumber, onFailed, onViewOrders }: {
  orderNumber: string;
  onFailed: () => void;
  onViewOrders: () => void;
}) {
  const [phase, setPhase] = useState<"confirming" | "paid" | "failed">("confirming");
  const statusPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    statusPanel.current?.parentElement?.scrollIntoView?.({ block: "center" });
  }, [phase]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    let deadline = Date.now() + 60_000;
    let checkingStatus = false;
    let complete = false;
    const poll = async () => {
      if (!active || checkingStatus || complete) return;
      checkingStatus = true;
      try {
        const order = await fetchOrderDetails(orderNumber);
        if (!active) return;
        const status = order.status?.toUpperCase();
        if (status === "PAID" || status === "FAILED") {
          complete = true;
          setPhase(status === "PAID" ? "paid" : "failed");
          return;
        }
      } catch {
        // A failed status read leaves the payment pending.
      } finally {
        checkingStatus = false;
      }
      if (active && Date.now() < deadline) timer = window.setTimeout(poll, 3000);
    };
    const checkOnReturn = () => {
      window.clearTimeout(timer);
      deadline = Date.now() + 60_000;
      void poll();
    };
    window.addEventListener("focus", checkOnReturn);
    void poll();
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("focus", checkOnReturn);
    };
  }, [orderNumber]);

  useEffect(() => {
    if (phase === "failed") onFailed();
  }, [phase, onFailed]);

  if (phase === "failed") return null;
  return (
    <div ref={statusPanel} className="grid gap-3 border-t border-violet-100 px-3 pb-3 pt-2.5">
      <div role="status" className="flex items-center gap-2 text-sm font-semibold text-violet-950">
        {phase === "paid" ? (
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : (
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-50 text-violet-700">
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
          </span>
        )}
        <span>{phase === "paid" ? "Payment success" : "Payment processing"}</span>
      </div>
      {phase === "paid" && (
        <button type="button" onClick={onViewOrders}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600">
          View vouchers
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
