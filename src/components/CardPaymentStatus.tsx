import { useEffect, useState, type ReactNode } from "react";
import { fetchOrderDetails } from "@/api/orderApi";
import PaymentProcessingModal from "@/components/PaymentProcessingModal";
import { decrypt } from "@/utils/encryption";

export const cardPaymentPopupOrderKey = "gift360.cardPaymentPopupOrder";

export function CardPaymentReturn({ fallback }: { fallback: ReactNode }) {
  const [popupOrder] = useState(() => {
    try {
      return sessionStorage.getItem(cardPaymentPopupOrderKey);
    } catch {
      return null;
    }
  });
  const [checking, setChecking] = useState(Boolean(popupOrder));

  useEffect(() => {
    if (!popupOrder) return;
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const token = (params.get("txnid") ?? params.get("txnId") ?? "").trim().replace(/ /g, "+");
    void (async () => {
      try {
        const reference = token ? await decrypt(token) : "";
        if (!active) return;
        if (reference?.includes("|") && reference.split("|")[0]?.trim() === popupOrder) {
          sessionStorage.removeItem(cardPaymentPopupOrderKey);
          window.close();
          return;
        }
      } catch {
        // The existing result page handles unmatched gateway returns.
      }
      if (active) setChecking(false);
    })();
    return () => { active = false; };
  }, [popupOrder]);

  return checking ? <p role="status" className="p-6 text-center text-violet-800">Return to the Gift360 payment tab to view your status.</p> : fallback;
}

export default function CardPaymentStatus({ orderNumber, onBack, onViewOrders }: {
  orderNumber: string;
  onBack: () => void;
  onViewOrders: () => void;
}) {
  const [phase, setPhase] = useState<"confirming" | "paid" | "failed">("confirming");

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    const deadline = Date.now() + 60_000;
    const poll = async () => {
      try {
        const order = await fetchOrderDetails(orderNumber);
        if (!active) return;
        const status = order.status?.toUpperCase();
        if (status === "PAID" || status === "FAILED") {
          setPhase(status === "PAID" ? "paid" : "failed");
          return;
        }
      } catch {
        // A failed status read leaves the payment pending.
      }
      if (active && Date.now() < deadline) timer = window.setTimeout(poll, 3000);
    };
    void poll();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [orderNumber]);

  return <PaymentProcessingModal
    open
    phase={phase}
    pendingPrompt={phase === "confirming"}
    onCheckStatus={() => undefined}
    onKeepWaiting={() => undefined}
    onRequestClose={onBack}
    onLeave={onBack}
    onBack={onBack}
    onViewOrders={onViewOrders}
  />;
}
