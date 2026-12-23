import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PayUsingSheet from "@/components/PayUsingSheet";
import type { PaymentMethodFee } from "@/api/brandsApi";
import { fetchOrderDetails } from "@/api/orderApi";
import { redirectCardPayment } from "@/lib/cardPaymentReturn";

vi.mock("@/api/orderApi", () => ({ fetchOrderDetails: vi.fn() }));
vi.mock("@/lib/cardPaymentReturn", () => ({ redirectCardPayment: vi.fn() }));
// CanvasText intentionally keeps visible payment amounts out of DOM text.
// JSDOM has no canvas implementation, so model its rendered output as hidden.
vi.mock("@/components/CanvasText", () => ({
  default: ({ value }: { value: string }) => <span aria-hidden="true">{value}</span>,
}));

vi.mock("@/hooks/useUpiIntentPayment", () => ({
  useUpiIntentPayment: () => ({ phase: "idle", stop: () => {} }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it.each([
  ["DC", "Debit Card", 1.5, "PAID"],
  ["CC", "Credit Card", 2.5, "FAILED"],
])(
  "handles the verified result for %s in the originating sheet", async (code, label, feeValue, status) => {
  vi.stubEnv("VITE_CARD_ENTRY_PREVIEW", "true");
  vi.mocked(fetchOrderDetails).mockResolvedValue({
    status,
  } as Awaited<ReturnType<typeof fetchOrderDetails>>);
  const openTab = vi.spyOn(window, "open");
  const start = vi.fn((_code: string, receive?: (url: URL | null, hostedUrl?: string) => void) => {
    receive?.(null, "https://checkout.example.test/fixture");
  });
  const props = {
    open: true, orderNumber: "fixture", cashAmount: 100,
    methods: [
      { code, label, feeType: "FLAT", feeValue },
      { code: "NB", label: "Net Banking", feeType: "FLAT", feeValue: 30 },
    ] as PaymentMethodFee[],
    onClose: vi.fn(), onLeavePending: vi.fn(), onPaid: () => {}, onCardMethod: start,
  };
  const { unmount } = render(<PayUsingSheet {...props} />);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(label) }));
  const number = screen.getByLabelText("Card number") as HTMLInputElement;
  fireEvent.change(number, { target: { value: "0000" } });
  expect(number.value).toBe("0000");
  const expiry = screen.getByLabelText("Expiry") as HTMLInputElement;
  fireEvent.change(expiry, { target: { value: "1/29" } });
  fireEvent.blur(expiry);
  expect(expiry.value).toBe("01/29");
  fireEvent.change(expiry, { target: { value: "7" } });
  expect(expiry.value).toBe("07/");
  const holder = screen.getByLabelText("Cardholder name") as HTMLInputElement;
  fireEvent.change(holder, { target: { value: "test customer" } });
  expect(holder.value).toBe("TEST CUSTOMER");
  const cvv = screen.getByLabelText("CVV") as HTMLInputElement;
  fireEvent.change(cvv, { target: { value: "0a71" } });
  expect(cvv.value).toBe("071");
  expect(start).not.toHaveBeenCalled();
  const gst = Math.round(feeValue * 0.18 * 100) / 100;
  fireEvent.click(screen.getByRole("button", { name: `Pay ₹${(100 + feeValue + gst).toFixed(2)}` }));
  expect(screen.queryByTitle("Secure card details")).toBeNull();
  expect(start).toHaveBeenCalledExactlyOnceWith(code, expect.any(Function));
  expect(openTab).not.toHaveBeenCalled();
  expect(redirectCardPayment).toHaveBeenCalledWith("https://checkout.example.test/fixture",
    expect.objectContaining({ orderNumber: "fixture", methods: props.methods, cardMethodCode: code }));
  unmount();
  render(<PayUsingSheet {...props} restoredCardPayment />);
  expect(screen.getByRole("dialog", { name: "Pay using" })).toBeInTheDocument();
  const selectedCard = screen.getByRole("button", { name: new RegExp(label) });
  expect(selectedCard.nextElementSibling).toContainElement(screen.getByText("Payment processing"));
  expect(screen.getByRole("button", { name: /Net Banking/ })).toBeInTheDocument();
  expect(screen.queryByRole("dialog", { name: "Payment processing" })).toBeNull();
  if (status === "PAID") {
    expect(await screen.findByText("Payment success")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View vouchers" }));
    expect(props.onLeavePending).toHaveBeenCalledWith("fixture");
  } else {
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
  }
  expect(fetchOrderDetails).toHaveBeenCalledWith("fixture");
  expect(screen.getByRole("dialog", { name: "Pay using" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: new RegExp(label) })).toBeDisabled();
});

it.each([[" dc ", "Debit Card", "DC"], ["CC", "Credit Card", "CC"]])(
  "opens %s inside the payment sheet",
  (code, label, expectedCode) => {
    vi.stubEnv("VITE_CARD_ENTRY_PREVIEW", "false");
    const url = new URL("https://testpay.easebuzz.in/v2/pay/fixture?iframe=true");
    const start = vi.fn((_: string, inline?: (url: URL | null) => void) => inline?.(url));
    const method = { code, label } as PaymentMethodFee;
    render(<PayUsingSheet open orderNumber="fixture" cashAmount={100} methods={[method]}
      onClose={() => {}} onLeavePending={() => {}} onPaid={() => {}} onCardMethod={start} />);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(label) }));
    expect(start).toHaveBeenCalledWith(expectedCode, expect.any(Function));
    const frame = screen.getByTitle("Secure card details");
    expect(frame.getAttribute("src")).toBe(url.href);
    expect(frame.getAttribute("sandbox")).not.toContain("allow-top-navigation");
    expect(screen.getByRole("dialog", { name: "Pay using" }).contains(frame)).toBe(true);
  },
);
