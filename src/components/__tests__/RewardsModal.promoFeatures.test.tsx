import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import RewardsModal from "../RewardsModal";

const state = vi.hoisted(() => ({
  features: { instagramReelEnabled: false, quizEnabled: false },
}));

vi.mock("@/hooks/usePromoFeatures", () => ({
  usePromoFeatures: () => state.features,
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuthContext: () => ({ user: null }),
}));
vi.mock("wouter", () => ({
  useLocation: () => ["/rewards", vi.fn()],
}));

describe("RewardsModal feature visibility", () => {
  beforeEach(() => {
    state.features = { instagramReelEnabled: false, quizEnabled: false };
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

  it("shows an empty state when both offers are disabled", () => {
    render(<RewardsModal open onClose={vi.fn()} />);
    expect(screen.getByText(/No reward offers are available right now/)).toBeInTheDocument();
  });
});
