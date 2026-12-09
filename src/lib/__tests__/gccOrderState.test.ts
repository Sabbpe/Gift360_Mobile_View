import { describe, expect, it } from "vitest";
import { gccIssuanceState } from "../gccOrderState";

describe("GCC issuance state", () => {
  const order = { status: "PAID", __fetchType: "GCC_QUOTE" };

  it("follows provider recovery on the same paid order", () => {
    expect(gccIssuanceState(order)).toBe("GCC_PROCESSING");
    expect(gccIssuanceState({ ...order, items: [{ provider_status: "COMPLETE" }] })).toBe("COMPLETE");
    expect(gccIssuanceState({ ...order, items: [{ provider_status: "REFUND_REQUIRED" }] })).toBe("REFUND_REQUIRED");
  });

  it("preserves unpaid GCC and legacy order classification", () => {
    expect(gccIssuanceState({ ...order, status: "PENDING" })).toBeUndefined();
    expect(gccIssuanceState({ ...order, __fetchType: "NORMAL" })).toBeUndefined();
  });
});
