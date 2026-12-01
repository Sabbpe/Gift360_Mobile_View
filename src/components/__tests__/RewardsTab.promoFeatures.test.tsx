import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import RewardsTab from "../RewardsTab";

const state = vi.hoisted(() => ({
  features: { instagramReelEnabled: false, quizEnabled: false },
}));

vi.mock("@/hooks/usePromoFeatures", () => ({
  usePromoFeatures: () => state.features,
}));

const renderTab = (clientId?: string) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(<RewardsTab clientId={clientId} />, { wrapper });
};

describe("Profile rewards tab feature visibility", () => {
  beforeEach(() => {
    state.features = { instagramReelEnabled: false, quizEnabled: false };
  });

  it("hides all offers when both flags are off", () => {
    const { container } = renderTab("client-1");
    expect(container.firstChild).toBeNull();
  });

  it("shows the Instagram offer only when its flag is on", () => {
    state.features.instagramReelEnabled = true;
    renderTab("client-1");
    expect(screen.getByText("Share your Gift360 story, win 100 SuperCoins")).toBeInTheDocument();
    expect(screen.queryByText("Dussehra quiz offer is active")).not.toBeInTheDocument();
  });
});
