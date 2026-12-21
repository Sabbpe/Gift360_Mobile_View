import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PaymentResult from "@/pages/PaymentResult";
import { RecoveredCardPanel } from "../CardPaymentStatus";
import { recoverCard, type RecoveredCard } from "@/lib/cardPaymentReturn";

const { readOrder, resume } = vi.hoisted(() => ({
  readOrder: vi.fn(), resume: vi.fn(async () => null),
}));
vi.mock("@/api/orderApi", () => ({ fetchOrderDetails: readOrder }));
vi.mock("@/api/sessionResumeApi", () => ({ resumeSession: resume }));
vi.mock("@/utils/encryption", () => ({ decrypt: async () => "fixture|reference" }));
vi.mock("wouter", () => ({
  useSearch: () => "status=SUCCESS&txnid=fixture", useLocation: () => ["/payment-result", vi.fn()],
}));
vi.mock("@/components/Header", () => ({ default: () => null }));
vi.mock("@/components/Footer", () => ({ default: () => null }));
vi.mock("@/components/FeedbackOrchestrator", () => ({ promptFeedback: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuthContext: () => ({ setUser: vi.fn() }) }));
vi.mock("@/contexts/NotificationContext", () => ({ useNotification: () => ({ addNotification: vi.fn() }) }));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("waits for a paid order even on a successful return URL", async () => {
  readOrder.mockResolvedValue({ orderNumber: "fixture", feeMethod: "UPI", status: "PENDING" });
  render(<PaymentResult onCardReturn={vi.fn()} />);
  await screen.findByText("Waiting for payment confirmation.", {}, { timeout: 4000 });
  expect(screen.queryByText(/payment successful/i)).toBeNull();
});

it.each([["DC", "Debit Card"], ["CC", "Credit Card"]])("recovers the %s panel without a saved checkout", async (feeMethod, label) => {
  const viewOrders = vi.fn();
  function Return() {
    const [card, setCard] = useState<RecoveredCard>();
    return card
      ? <RecoveredCardPanel card={card} onClose={vi.fn()} onViewOrders={viewOrders} />
      : <PaymentResult onCardReturn={setCard} />;
  }
  const order = { orderNumber: "fixture", feeMethod, status: "PENDING" };
  readOrder.mockResolvedValue(order);
  render(<Return />);
  expect(await screen.findByRole("dialog", { name: label })).toBeTruthy();
  expect(resume).toHaveBeenCalledOnce();
  expect(screen.queryByText("Payment successful")).toBeNull();
  expect(screen.queryByText("View vouchers")).toBeNull();
  readOrder.mockResolvedValue({ ...order, status: "PAID" });
  fireEvent.focus(window);
  fireEvent.click(await screen.findByRole("button", { name: "View vouchers" }));
  expect(screen.getByText("Payment success")).toBeTruthy();
  expect(viewOrders).toHaveBeenCalledOnce();
});

it("ignores unrelated orders and non-card methods", () => {
  expect(recoverCard("a", { orderNumber: "b", feeMethod: "DC" })).toBeNull();
  for (const feeMethod of ["UPI", "NB", null]) {
    expect(recoverCard("a", { orderNumber: "a", feeMethod })).toBeNull();
  }
});
