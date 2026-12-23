import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("wouter", () => ({ useLocation: () => ["/orders", () => {}] }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuthContext: () => ({ user: { clientId: "client-1" } }),
}));
vi.mock("@/api/feedbackApi", () => ({ getFeedbackStatus: vi.fn() }));
vi.mock("@/components/FeedbackForm", () => ({
  default: ({ open }: { open: boolean }) =>
    open ? <div data-testid="feedback-form" /> : null,
  hasSubmittedFeedback: () => false,
}));

import { getFeedbackStatus } from "@/api/feedbackApi";
import FeedbackOrchestrator, {
  hasPromptedPostPaymentFeedback,
  promptFeedback,
  postPaymentPromptedKey,
} from "@/components/FeedbackOrchestrator";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
  setItem: (key: string, value: string) => { store.set(key, String(value)); },
  removeItem: (key: string) => { store.delete(key); },
  clear: () => { store.clear(); },
  key: (index: number) => Array.from(store.keys())[index] ?? null,
  get length() { return store.size; },
});

beforeEach(() => {
  store.clear();
  vi.mocked(getFeedbackStatus).mockResolvedValue({ submitted: false } as never);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("shows post-payment feedback only once per user, even after dismiss/re-login", async () => {
  const first = render(<FeedbackOrchestrator />);
  await waitFor(() => expect(getFeedbackStatus).toHaveBeenCalledWith("client-1"));

  await act(async () => {
    promptFeedback("voucher-fetched");
  });
  expect(await screen.findByTestId("feedback-form")).toBeInTheDocument();
  expect(hasPromptedPostPaymentFeedback("client-1")).toBe(true);
  expect(localStorage.getItem(postPaymentPromptedKey("client-1"))).toBe("true");

  // Dismiss + "next login" (fresh component) → must not prompt again.
  first.unmount();
  render(<FeedbackOrchestrator />);
  await act(async () => {
    promptFeedback("voucher-fetched");
    promptFeedback("voucher-fetched");
  });
  await new Promise((r) => setTimeout(r, 20));
  expect(screen.queryByTestId("feedback-form")).toBeNull();
});

it("keeps the one-time flag separate per user id", () => {
  localStorage.setItem(postPaymentPromptedKey("client-1"), "true");
  expect(hasPromptedPostPaymentFeedback("client-1")).toBe(true);
  expect(hasPromptedPostPaymentFeedback("client-2")).toBe(false);
});


