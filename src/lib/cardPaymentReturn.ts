import type { PaymentMethodFee } from "@/api/brandsApi";

const storageKey = "gift360.cardPaymentReturn";

export type RecoveredCard = { orderNumber: string; code: "DC" | "CC" };

export function recoverCard(orderNumber: string, details: { orderNumber: string; feeMethod?: string | null }): RecoveredCard | null {
  const code = details.feeMethod?.trim().toUpperCase();
  return orderNumber && details.orderNumber === orderNumber && (code === "DC" || code === "CC")
    ? { orderNumber, code }
    : null;
}

export interface CardPaymentSnapshot {
  orderNumber: string;
  cashAmount: number;
  amountLabel?: string;
  methods: PaymentMethodFee[];
  cardMethodCode?: string;
  lockCardMethod?: boolean;
}

export function redirectCardPayment(hostedUrl: string, checkout: CardPaymentSnapshot) {
  const url = new URL(hostedUrl);
  if (url.protocol !== "https:") throw new Error("Invalid card checkout URL");
  sessionStorage.setItem(storageKey, JSON.stringify({
    ...checkout,
    returnPath: window.location.pathname + window.location.search + window.location.hash,
    startedAt: Date.now(),
  }));
  window.location.assign(url.href);
}

export function readCardPaymentReturn(): (CardPaymentSnapshot & { returnPath: string }) | null {
  try {
    const checkout = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (typeof checkout?.orderNumber !== "string" || !Number.isFinite(checkout.cashAmount) ||
        !Array.isArray(checkout.methods) || typeof checkout.returnPath !== "string" ||
        !checkout.returnPath.startsWith("/") || !Number.isFinite(checkout.startedAt) ||
        Date.now() - checkout.startedAt > 60 * 60 * 1000 ||
        new URL(checkout.returnPath, window.location.origin).origin !== window.location.origin) return null;
    return checkout;
  } catch {
    return null;
  }
}

export function clearCardPaymentReturn() {
  sessionStorage.removeItem(storageKey);
}
