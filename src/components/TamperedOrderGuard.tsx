import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ORDER_TAMPERED_EVENT } from "@/lib/orderSecurity";

interface TamperedOrderEvent {
  orderNumber?: string;
}

export default function TamperedOrderGuard() {
  const [, setLocation] = useLocation();
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    const handleTamperedOrder = (event: Event) => {
      const detail = (event as CustomEvent<TamperedOrderEvent>).detail;
      setOrderNumber(detail?.orderNumber ?? "");
    };

    window.addEventListener(ORDER_TAMPERED_EVENT, handleTamperedOrder);
    return () => window.removeEventListener(ORDER_TAMPERED_EVENT, handleTamperedOrder);
  }, []);

  if (orderNumber === null) return null;

  return (
    <div
      className="fixed inset-0 z-[50000] grid place-items-center bg-black/65 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="tampered-checkout-title"
      aria-describedby="tampered-checkout-description"
    >
      <section className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl">
        <h2 id="tampered-checkout-title" className="text-xl font-bold text-red-700">
          Checkout stopped
        </h2>
        <p id="tampered-checkout-description" className="mt-3 text-sm text-gray-700">
          The server flagged this order as tampered. Payment and checkout actions are blocked.
        </p>
        {orderNumber && (
          <p className="mt-3 break-all font-mono text-xs text-gray-500">Order {orderNumber}</p>
        )}
        <button
          type="button"
          onClick={() => {
            setOrderNumber(null);
            setLocation("/orders");
          }}
          className="mt-5 rounded-full bg-[#5B3FFF] px-5 py-3 text-sm font-semibold text-white"
        >
          View My Orders
        </button>
      </section>
    </div>
  );
}
