import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PayUsingSheet from "@/components/PayUsingSheet";
import type { PaymentMethodFee } from "@/api/brandsApi";

vi.mock("@/hooks/useUpiIntentPayment", () => ({
  useUpiIntentPayment: () => ({ phase: "idle", stop: () => {} }),
}));

afterEach(() => vi.unstubAllEnvs());

it.each([["DC", "Debit Card", 1.5], ["CC", "Credit Card", 2.5]])(
  "formats %s preview fields and starts hosted checkout only on Pay", (code, label, feeValue) => {
  vi.stubEnv("VITE_CARD_ENTRY_PREVIEW", "true");
  const start = vi.fn();
  render(<PayUsingSheet open orderNumber="fixture" cashAmount={100}
    methods={[{ code, label, feeType: "FLAT", feeValue } as PaymentMethodFee]}
    onClose={() => {}} onLeavePending={() => {}} onPaid={() => {}} onCardMethod={start} />);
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
  fireEvent.click(screen.getByRole("button", { name: `Pay ₹${(100 + feeValue).toFixed(2)}` }));
  expect(screen.queryByTitle("Secure card details")).toBeNull();
  expect(start).toHaveBeenCalledExactlyOnceWith(code);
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
