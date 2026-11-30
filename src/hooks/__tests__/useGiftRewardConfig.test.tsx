import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { fetchGiftRewardConfig, GIFT_REWARD_OFF } from "@/api/giftRewardApi";
import { useGiftRewardConfig, isGiftRewardEligible } from "../useGiftRewardConfig";

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/valuedesignApi", () => ({ brandApi: { get: api.get } }));

// One client per test (a client created inside the wrapper would be rebuilt on every render).
const makeWrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
};

// Braces matter: an arrow that RETURNS the mock would be run again as a clean-up step after each test.
beforeEach(() => {
  api.get.mockReset();
});

describe("what the server tells the app", () => {
  it("switch ON: the numbers come through", async () => {
    api.get.mockResolvedValue({ data: { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 } });
    expect(await fetchGiftRewardConfig()).toEqual({ enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 });
  });
  it("switch OFF: off", async () => {
    api.get.mockResolvedValue({ data: { enabled: false } });
    expect(await fetchGiftRewardConfig()).toEqual(GIFT_REWARD_OFF);
  });
  it("anything odd is treated as off", async () => {
    for (const data of [null, {}, "x", { enabled: "true" }, { enabled: true }, { enabled: true, coins: 0, minVoucherValue: 50 }, { enabled: true, coins: "abc", minVoucherValue: 50 }]) {
      api.get.mockResolvedValue({ data });
      expect(await fetchGiftRewardConfig()).toEqual(GIFT_REWARD_OFF);
    }
  });
});

describe("useGiftRewardConfig", () => {
  it("is off while loading, then on when the server says on", async () => {
    api.get.mockResolvedValue({ data: { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 } });
    const { result } = renderHook(() => useGiftRewardConfig(), { wrapper: makeWrapper() });
    expect(result.current.enabled).toBe(false);
    await waitFor(() => expect(result.current.enabled).toBe(true));
    expect(result.current.coins).toBe(10);
  });
  it("stays off when the server cannot be reached (for example before the backend is deployed)", async () => {
    api.get.mockRejectedValue(new Error("404"));
    const { result } = renderHook(() => useGiftRewardConfig(), { wrapper: makeWrapper() });
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current.enabled).toBe(false);
  });
});

describe("isGiftRewardEligible", () => {
  const on = { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 };
  it("only vouchers of 50 or more qualify, and only while the switch is on", () => {
    expect(isGiftRewardEligible(on, "49.99")).toBe(false);
    expect(isGiftRewardEligible(on, 40)).toBe(false);
    expect(isGiftRewardEligible(on, "50")).toBe(true);
    expect(isGiftRewardEligible(on, "100")).toBe(true);
    expect(isGiftRewardEligible(on, "")).toBe(false);
    expect(isGiftRewardEligible(on, null)).toBe(false);
    expect(isGiftRewardEligible(on, "abc")).toBe(false);
    expect(isGiftRewardEligible(GIFT_REWARD_OFF, "100")).toBe(false);
  });
});
