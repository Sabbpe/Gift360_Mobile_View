import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import GiftingRewardBanner from "../GiftingRewardBanner";

const state = vi.hoisted(() => ({ config: { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 } }));
vi.mock("@/hooks/useGiftRewardConfig", () => ({ useGiftRewardConfig: () => state.config }));

beforeEach(() => { state.config = { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 }; });

describe("GiftingRewardBanner (the picture inside the gift form)", () => {
  it("shows the image only: no text and no button", () => {
    const { container } = render(<GiftingRewardBanner />);
    expect(screen.getByAltText(/Send your vouchers as a gift to your loved ones and get \+10 SuperCoins/i)).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.textContent).toBe("");
  });

  it("the coins in the picture's description come from the server setting", () => {
    state.config = { enabled: true, coins: 25, minVoucherValue: 50, monthlyCap: 3 };
    render(<GiftingRewardBanner />);
    expect(screen.getByAltText(/get \+25 SuperCoins/i)).toBeInTheDocument();
  });

  it("when the server switch is off, nothing is drawn at all", () => {
    state.config = { enabled: false, coins: 0, minVoucherValue: 0, monthlyCap: 0 };
    const { container } = render(<GiftingRewardBanner />);
    expect(container.innerHTML).toBe("");
  });
});
