import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { fetchPromoFeatures, PROMO_FEATURES_OFF } from "@/api/promoFeaturesApi";
import { usePromoFeatures } from "../usePromoFeatures";

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/valuedesignApi", () => ({ brandApi: { get: api.get } }));

const makeWrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
};

beforeEach(() => {
  api.get.mockReset();
});

describe("promo feature config", () => {
  it("reads independent server switches", async () => {
    api.get.mockResolvedValue({
      data: { instagramReelEnabled: true, quizEnabled: false },
    });
    await expect(fetchPromoFeatures()).resolves.toEqual({
      instagramReelEnabled: true,
      quizEnabled: false,
    });
  });

  it("accepts only explicit true values and fails closed on malformed data", async () => {
    const cases = [
      { data: null, quizEnabled: false },
      { data: {}, quizEnabled: false },
      { data: "x", quizEnabled: false },
      { data: { instagramReelEnabled: "true", quizEnabled: true }, quizEnabled: true },
    ];
    for (const { data, quizEnabled } of cases) {
      api.get.mockResolvedValue({ data });
      const result = await fetchPromoFeatures();
      expect(result.instagramReelEnabled).toBe(false);
      expect(result.quizEnabled).toBe(quizEnabled);
    }
  });

  it("stays off while loading and when the request fails", async () => {
    api.get.mockRejectedValue(new Error("network error"));
    const { result } = renderHook(() => usePromoFeatures(), { wrapper: makeWrapper() });
    expect(result.current).toEqual(PROMO_FEATURES_OFF);
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(result.current).toEqual(PROMO_FEATURES_OFF);
  });
});
