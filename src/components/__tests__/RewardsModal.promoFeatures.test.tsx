import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import RewardsModal from "../RewardsModal";

const state = vi.hoisted(() => ({
  features: { instagramReelEnabled: false, quizEnabled: false },
  referralEnabled: false,
  giftEnabled: false,
}));

vi.mock("@/hooks/usePromoFeatures", () => ({
  usePromoFeatures: () => state.features,
}));
vi.mock("@/hooks/useGiftRewardConfig", () => ({
  useGiftRewardConfig: () => ({ enabled: state.giftEnabled, coins: 10, minVoucherValue: 1 }),
}));
vi.mock("@/components/AdditionalRewardOffers", async (importOriginal) => ({
  ...await importOriginal<typeof import("../AdditionalRewardOffers")>(),
  useReferralReward: () => state.referralEnabled,
}));
vi.mock("@/components/ConfiguredImage", () => ({ default: () => null }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuthContext: () => ({ user: null }),
}));
vi.mock("wouter", () => ({
  useLocation: () => ["/rewards", vi.fn()],
}));

describe("RewardsModal feature visibility", () => {
  beforeEach(() => {
    state.features = { instagramReelEnabled: false, quizEnabled: false };
    state.referralEnabled = false;
    state.giftEnabled = false;
  });

  it("shows each offer only when its own flag is enabled", () => {
    state.features = { instagramReelEnabled: true, quizEnabled: false };
    const { rerender } = render(<RewardsModal open onClose={vi.fn()} />);
    expect(screen.getByText(/Share your Gift360 story/)).toBeInTheDocument();
    expect(screen.queryByText(/Answer 5 questions/)).not.toBeInTheDocument();

    state.features = { instagramReelEnabled: false, quizEnabled: true };
    rerender(<RewardsModal open onClose={vi.fn()} />);
    expect(screen.queryByText(/Share your Gift360 story/)).not.toBeInTheDocument();
    expect(screen.getByText(/Answer 5 questions/)).toBeInTheDocument();
  });

  it("shows all four enabled offers even when the referral image is unavailable", () => {
    state.features = { instagramReelEnabled: true, quizEnabled: true };
    state.referralEnabled = true;
    state.giftEnabled = true;
    render(<RewardsModal open onClose={vi.fn()} />);

    expect(screen.getByText(/Answer 5 questions/)).toBeInTheDocument();
    expect(screen.getByText(/Share your Gift360 story/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Referral Program" })).toBeInTheDocument();
    expect(screen.getByText(/Earn \+10 SuperCoins for an eligible voucher gift/)).toBeInTheDocument();
    expect(screen.queryByText(/No reward offers are available right now/)).not.toBeInTheDocument();
  });

  it("shows an empty state when all offers are disabled", () => {
    render(<RewardsModal open onClose={vi.fn()} />);
    expect(screen.getByText(/No reward offers are available right now/)).toBeInTheDocument();
  });
});
