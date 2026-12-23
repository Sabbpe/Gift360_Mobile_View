import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/lib/valuedesignApi", () => ({
  giftcardApiClient: { get: vi.fn() },
}));

import { giftcardApiClient } from "@/lib/valuedesignApi";
import { buildCheckoutUrl, redirectToCheckout } from "@/lib/checkoutRedirect";

afterEach(() => {
  vi.clearAllMocks();
});

it("builds the hosted checkout URL with order, token and amount", () => {
  const url = buildCheckoutUrl(
    "https://checkoutuat.sabbpe.com",
    "ORD-1",
    "cGF5bG9hZA.sig",
    101.77,
  );
  expect(url).toBe(
    "https://checkoutuat.sabbpe.com/?orderNumber=ORD-1&checkoutToken=cGF5bG9hZA.sig&amount=101.77&demo=1",
  );
});

it("uses the server-issued amount when a token is fetched", async () => {
  vi.mocked(giftcardApiClient.get).mockResolvedValue({
    data: {
      orderNumber: "ORD-1",
      amount: 101.77,
      checkoutToken: "payload.signature",
      expiresAt: 9999999999,
    },
  } as never);

  await expect(redirectToCheckout("ORD-1", 100)).resolves.toBe(true);
  expect(giftcardApiClient.get).toHaveBeenCalledWith("/orders/ORD-1/checkout-token");
});

it("returns false when the token fetch fails so callers keep the old flow", async () => {
  vi.mocked(giftcardApiClient.get).mockRejectedValue(new Error("network down"));

  await expect(redirectToCheckout("ORD-1", 101.77)).resolves.toBe(false);
});

it("returns false when the backend responds without a token", async () => {
  vi.mocked(giftcardApiClient.get).mockResolvedValue({ data: {} } as never);

  await expect(redirectToCheckout("ORD-1", 101.77)).resolves.toBe(false);
});
