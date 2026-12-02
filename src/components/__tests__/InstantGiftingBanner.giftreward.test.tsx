import { describe, it, expect, vi, beforeEach, beforeAll } from "vitest";
import { render as renderWithTestingLibrary, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement, ReactNode } from "react";
import InstantGiftingBanner from "../InstantGiftingBanner";

const state = vi.hoisted(() => ({
  config: { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 },
  navigate: vi.fn(),
}));
vi.mock("@/hooks/useGiftRewardConfig", () => ({ useGiftRewardConfig: () => state.config }));
vi.mock("wouter", () => ({ useLocation: () => ["/", state.navigate] }));
vi.mock("@/components/SuperCoinIntroModal", () => ({ default: () => null }));

beforeAll(() => {
  // jsdom has neither of these
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: true, media: q, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(), onchange: null, dispatchEvent: vi.fn(),
  })) as any;
  (Element.prototype as any).scrollTo = vi.fn();
});

beforeEach(() => {
  state.config = { enabled: true, coins: 10, minVoucherValue: 50, monthlyCap: 3 };
  state.navigate.mockReset();
});

const dots = () => screen.getAllByRole("button", { name: /Go to slide/ });

function render(ui: ReactElement, urls: Record<string, string> = {}) {
  const client = new QueryClient();
  client.setQueryData(["page-backdrops"], urls);
  return renderWithTestingLibrary(ui, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

describe("Home carousel and the gifting reward slide", () => {
  it("uses configured responsive artwork and restores bundled variants on load failure", () => {
    const small = "https://example.com/app-480.webp";
    const wide = "https://example.com/app-800.webp";
    const appBanner = () => screen.getByAltText(/Gift360 is now on Google Play/i);
    render(<InstantGiftingBanner />, { "gifting-app-480": small, "gifting-app-800": wide });
    expect(appBanner()).toHaveAttribute("srcset", `${small} 480w, ${wide} 800w`);
    fireEvent.error(appBanner());
    expect(appBanner().getAttribute("srcset")).toContain("app-download-banner-800.webp");
  });

  it("switch ON: a gifting slide comes first, and there are four dots", () => {
    render(<InstantGiftingBanner />);
    expect(screen.getByTestId("gift-reward-slide")).toBeInTheDocument();
    expect(screen.getByAltText(/get \+10 SuperCoins/i)).toBeInTheDocument();
    expect(dots()).toHaveLength(4);
    const slides = document.querySelectorAll(".snap-start");
    expect(slides[0]).toBe(screen.getByTestId("gift-reward-slide"));
  });

  it("tapping the slide opens My Vouchers (/orders), where a voucher can be gifted", () => {
    render(<InstantGiftingBanner />);
    fireEvent.click(screen.getByRole("button", { name: /Send your vouchers as a gift/i }));
    expect(state.navigate).toHaveBeenCalledWith("/orders");
  });

  it("the callout says Send a gift", () => {
    render(<InstantGiftingBanner />);
    expect(screen.getByText("Send a gift")).toBeInTheDocument();
  });

  it("SWITCH OFF: no gifting slide, three dots, the other slides are untouched", () => {
    state.config = { enabled: false, coins: 0, minVoucherValue: 0, monthlyCap: 0 };
    render(<InstantGiftingBanner />);
    expect(screen.queryByTestId("gift-reward-slide")).toBeNull();
    expect(screen.queryByAltText(/get \+10 SuperCoins/i)).toBeNull();
    expect(dots()).toHaveLength(3);
    expect(screen.getByAltText(/Gift360 is now on Google Play/i)).toBeInTheDocument();
    expect(screen.getByAltText(/Turn SuperCoins into gift vouchers/i)).toBeInTheDocument();
  });

  it("switching OFF while the page is open removes the slide and the extra dot", () => {
    const { rerender } = render(<InstantGiftingBanner />);
    expect(dots()).toHaveLength(4);
    state.config = { enabled: false, coins: 0, minVoucherValue: 0, monthlyCap: 0 };
    rerender(<InstantGiftingBanner />);
    expect(screen.queryByTestId("gift-reward-slide")).toBeNull();
    expect(dots()).toHaveLength(3);
  });
});
