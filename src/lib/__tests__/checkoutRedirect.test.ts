import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/lib/valuedesignApi", () => ({
  giftcardApiClient: { get: vi.fn() },
}));

import { giftcardApiClient } from "@/lib/valuedesignApi";
import { defaultCheckoutHandlers, openHostedCheckout } from "@/lib/checkoutRedirect";

afterEach(() => {
  vi.clearAllMocks();
  delete window.SabbPeCheckout;
});

it("opens the embedded checkout with the order number and signed token only", async () => {
  vi.mocked(giftcardApiClient.get).mockResolvedValue({
    data: {
      orderNumber: "ORD-1",
      amount: 101.77,
      checkoutToken: "payload.signature",
      expiresAt: 9999999999,
    },
  } as never);
  const open = vi.fn();
  window.SabbPeCheckout = { open };

  await expect(openHostedCheckout("ORD-1")).resolves.toBe(true);

  expect(giftcardApiClient.get).toHaveBeenCalledWith("/orders/ORD-1/checkout-token");
  expect(open).toHaveBeenCalledTimes(1);
  const options = open.mock.calls[0][0] as Record<string, unknown>;
  expect(options.orderNumber).toBe("ORD-1");
  expect(options.checkoutToken).toBe("payload.signature");
  // No amount / demo flags: the checkout verifies the token server-side.
  expect(options).not.toHaveProperty("amount");
  expect(options).not.toHaveProperty("demo");
});

it("returns false when the checkout loader is not on the page", async () => {
  vi.mocked(giftcardApiClient.get).mockResolvedValue({
    data: { orderNumber: "ORD-1", amount: 101.77, checkoutToken: "p.s", expiresAt: 1 },
  } as never);

  await expect(openHostedCheckout("ORD-1")).resolves.toBe(false);
});

it("returns false when the token fetch fails so callers keep the old flow", async () => {
  vi.mocked(giftcardApiClient.get).mockRejectedValue(new Error("network down"));

  await expect(openHostedCheckout("ORD-1")).resolves.toBe(false);
});

it("default handlers toast failure and cancellation", () => {
  const toast = vi.fn();
  const handlers = defaultCheckoutHandlers(toast);

  handlers.onFailed?.({ message: "Card declined" });
  expect(toast).toHaveBeenCalledWith(
    expect.objectContaining({ title: "Payment failed", description: "Card declined", variant: "destructive" }),
  );

  handlers.onCancelled?.({});
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Payment cancelled" }));
});
