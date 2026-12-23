// src/lib/checkoutRedirect.ts
import { giftcardApiClient } from "@/lib/valuedesignApi";

/** Hosted checkout base URL (UAT default; override with VITE_CHECKOUT_URL). */
export const CHECKOUT_BASE_URL: string =
  import.meta.env.VITE_CHECKOUT_URL || "https://checkoutuat.sabbpe.com";

export interface CheckoutTokenResponse {
  orderNumber: string;
  /** Server-computed payable: cash + platform fee + 18% GST on the fee. */
  amount: number | string;
  checkoutToken: string;
  expiresAt: number;
}

/** ?orderNumber=…&checkoutToken=…&amount=…&demo=1 — the amount the customer selected. */
export function buildCheckoutUrl(
  baseUrl: string,
  orderNumber: string,
  checkoutToken: string,
  amount: number | string,
): string {
  const url = new URL(baseUrl);
  url.searchParams.set("orderNumber", orderNumber);
  url.searchParams.set("checkoutToken", checkoutToken);
  url.searchParams.set("amount", String(amount));
  // demo=1: go straight into the checkout flow (no "uat design preview" page).
  url.searchParams.set("demo", "1");
  return url.toString();
}

/**
 * Fetches the signed checkout token from the backend — which computes the
 * payable (cash + fee + 18% GST on the fee) as the single source of truth —
 * then redirects to the hosted checkout. Returns false when the token could
 * not be fetched, so the caller can fall back to the in-app payment flow.
 */
export async function redirectToCheckout(
  orderNumber: string,
  amountHint: number,
): Promise<boolean> {
  try {
    const { data } = await giftcardApiClient.get<CheckoutTokenResponse>(
      `/orders/${orderNumber}/checkout-token`,
    );
    if (!data?.checkoutToken) return false;
    const amount = data.amount ?? amountHint;
    window.location.assign(
      buildCheckoutUrl(CHECKOUT_BASE_URL, orderNumber, data.checkoutToken, amount),
    );
    return true;
  } catch (error) {
    console.error(
      "[checkout] checkout-token fetch failed, falling back to in-app payment",
      error,
    );
    return false;
  }
}
