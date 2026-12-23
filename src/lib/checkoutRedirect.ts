// src/lib/checkoutRedirect.ts
import { giftcardApiClient } from "@/lib/valuedesignApi";

export interface CheckoutTokenResponse {
  orderNumber: string;
  /** Server-computed payable: cash + platform fee + 18% GST on the fee. */
  amount: number | string;
  checkoutToken: string;
  expiresAt: number;
}

export interface HostedCheckoutHandlers {
  onSuccess?: (data: unknown) => void;
  onFailed?: (data: unknown) => void;
  onCancelled?: (data: unknown) => void;
}

interface ToastInput {
  title: string;
  description?: string;
  variant?: "default" | "destructive";
  duration?: number;
}

declare global {
  interface Window {
    /** Loaded by <script src="https://checkoutuat.sabbpe.com/checkout.js">. */
    SabbPeCheckout?: { open: (options: Record<string, unknown>) => void };
  }
}

/**
 * Opens the embedded hosted checkout (checkoutuat.sabbpe.com) on top of the
 * current page. Fetches the signed checkoutToken from the backend first —
 * the checkout verifies it and charges the server-computed payable, so no
 * amount and no demo/preview flag is passed here.
 *
 * Returns false when the token can't be fetched or checkout.js isn't loaded,
 * so callers can fall back to the in-app payment flow.
 */
export async function openHostedCheckout(
  orderNumber: string,
  handlers: HostedCheckoutHandlers = {},
): Promise<boolean> {
  try {
    const apiBase = import.meta.env.VITE_GIFTCARD_API_URL || window.location.origin;
    const sessionTokenUrl = new URL("/v1/checkout/session/token", apiBase).toString();
    const { data } = await giftcardApiClient.post<CheckoutTokenResponse>(
      sessionTokenUrl,
      { orderNumber },
    );
    if (!data?.checkoutToken) return false;

    const checkout = window.SabbPeCheckout;
    if (!checkout || typeof checkout.open !== "function") {
      console.error("[checkout] checkout.js loader is not available on this page");
      return false;
    }

    checkout.open({
      orderNumber,
      checkoutToken: data.checkoutToken,
      onSuccess: handlers.onSuccess,
      onFailed: handlers.onFailed,
      onCancelled: handlers.onCancelled,
    });
    return true;
  } catch (error) {
    console.error(
      "[checkout] checkout-token fetch failed, falling back to in-app payment",
      error,
    );
    return false;
  }
}

/** Standard callbacks: success → orders page, failure/cancel → toast. */
export function defaultCheckoutHandlers(toast: (t: ToastInput) => void): HostedCheckoutHandlers {
  return {
    onSuccess: () => {
      toast({ title: "Payment successful", description: "Your vouchers are on the way." });
      window.location.assign("/orders");
    },
    onFailed: (data) => {
      const message =
        data && typeof data === "object" && "message" in data && typeof (data as { message?: unknown }).message === "string"
          ? (data as { message: string }).message
          : "Please try again.";
      toast({ title: "Payment failed", description: message, variant: "destructive" });
    },
    onCancelled: () => {
      toast({ title: "Payment cancelled", duration: 3000 });
    },
  };
}
