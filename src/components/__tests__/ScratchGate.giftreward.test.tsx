import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ScratchGate } from "../ScratchGate";

// ScratchGate reads consent state (DPDP C1/C2), which needs a QueryClient.
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity } },
});

const state = vi.hoisted(() => ({ config: { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 } }));
vi.mock("@/hooks/useGiftRewardConfig", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/useGiftRewardConfig")>()),
  useGiftRewardConfig: () => state.config,
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuthContext: () => ({ user: { name: "Test User" } }) }));
vi.mock("@/api/giftingApi", () => ({ getMediaUploadUrl: vi.fn() }));
vi.mock("wouter", () => ({
  Link: ({ href, children, className }: any) => <a href={href} className={className}>{children}</a>,
}));

const renderGate = (voucherAmount: string) =>
  render(
    <QueryClientProvider client={queryClient}>
      <ScratchGate
        open
        onClose={() => {}}
        onConfirmScratch={async () => {}}
        onConfirmGift={async () => {}}
        isScratchLoading={false}
        isGiftLoading={false}
        brandName="Amazon"
        voucherAmount={voucherAmount}
        orderItemId="oi-1"
      />
    </QueryClientProvider>
  );

beforeEach(() => {
  state.config = { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 };
  vi.stubGlobal("localStorage", { getItem: vi.fn().mockReturnValue(null) });
});

afterEach(() => vi.unstubAllGlobals());

describe("reveal-or-gift screen and the gifting reward", () => {
  it("a voucher of 100 shows 'Gift and get 10 SuperCoins' next to Gift to someone", () => {
    renderGate("100");
    expect(screen.getByTestId("gift-reward-message")).toHaveTextContent(/Gift and get 10 SuperCoins/);
  });

  it("exactly 50 still qualifies", () => {
    renderGate("50");
    expect(screen.getByTestId("gift-reward-message")).toBeInTheDocument();
  });

  it("a voucher under 50 shows no offer, on either screen", () => {
    renderGate("40");
    expect(screen.queryByTestId("gift-reward-message")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Gift to someone/ }));
    expect(screen.queryByTestId("gifting-reward-banner")).toBeNull();
  });

  it("opening the gift form shows the banner image", () => {
    renderGate("100");
    fireEvent.click(screen.getByRole("button", { name: /Gift to someone/ }));
    expect(screen.getByTestId("gifting-reward-banner")).toBeInTheDocument();
    expect(screen.getByAltText(/Send your vouchers as a gift/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Send Gift/ })).toBeInTheDocument();
  });

  it("the number of coins and the minimum come from the server settings", () => {
    state.config = { enabled: true, coins: 25, minVoucherValue: 200, monthlyCap: 3 };
    renderGate("100");
    expect(screen.queryByTestId("gift-reward-message")).toBeNull();
    renderGate("250");
    expect(screen.getByTestId("gift-reward-message")).toHaveTextContent(/Gift and get 25 SuperCoins/);
  });

  it("SWITCH OFF: no message and no banner, even for a 100 rupee voucher", () => {
    state.config = { enabled: false, coins: 0, minVoucherValue: 0, monthlyCap: 0 };
    renderGate("100");
    expect(screen.queryByTestId("gift-reward-message")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Gift to someone/ }));
    expect(screen.queryByTestId("gifting-reward-banner")).toBeNull();
    expect(screen.getByRole("button", { name: /Send Gift/ })).toBeInTheDocument();
  });

  it("Use myself and Decide later are unchanged", () => {
    renderGate("100");
    expect(screen.getByRole("button", { name: /Use myself/ })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /Decide later/ })).not.toBeDisabled();
  });
});
