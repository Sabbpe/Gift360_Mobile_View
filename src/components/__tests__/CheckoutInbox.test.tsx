import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CheckoutInbox from "@/pages/admin/CheckoutInbox";

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/valuedesignApi", () => ({ giftcardApiClient: { get, post } }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it.each([true, false])("limits acknowledgement to reviewers (%s)", async canReview => {
  vi.stubGlobal("localStorage", { getItem: () => "{}" });
  get.mockResolvedValue({ data: { count: 1, canReview, items: [{
    id: "fixture", reason: "AMOUNT_MISMATCH", currency: "INR", suffix: "34567890",
    expected_minor: 10000, observed_minor: 9900, last_seen: "2026-12-18T09:00:00Z"
  }] } });
  post.mockResolvedValue({});
  render(<QueryClientProvider client={new QueryClient()}><CheckoutInbox /></QueryClientProvider>);
  fireEvent.click(await screen.findByText("Checkout alerts (1 unread)"));
  expect(screen.getByText(/expected 100.00, observed 99.00/)).toBeTruthy();
  if (canReview) {
    fireEvent.click(screen.getByText("Acknowledge"));
    await waitFor(() => expect(post).toHaveBeenCalledWith("/orders/admin/checkout-incidents/fixture/acknowledge"));
  } else {
    expect(screen.queryByText("Acknowledge")).toBeNull();
  }
});
