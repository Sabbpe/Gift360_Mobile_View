import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PayUsingSheet, { type PaymentPreference } from "../PayUsingSheet";

const { start, launchUrl } = vi.hoisted(() => ({
  start: vi.fn(async () => ({ deeplink: "upi://pay?pa=fixture" })),
  launchUrl: vi.fn(),
}));
vi.mock("@/hooks/useUpiIntentPayment", () => ({
  useUpiIntentPayment: () => ({ phase: "idle", start, stop: () => {} }),
}));
vi.mock("@/lib/upiIntent", () => ({
  isIOS: () => false, launchUrl,
  resolveUpiUrl: (_url: string, _hosts: unknown, key: string) => "fixture:" + key,
}));
vi.mock("@/components/PaymentProcessingModal", () => ({
  default: ({ qrValue, onOtherMethods }: { qrValue?: string; onOtherMethods?: () => void }) =>
    <><span>{qrValue}</span>{onOtherMethods && <button>Switch payment</button>}</>,
}));

const props = {
  open: true, orderNumber: "", cashAmount: 80, showOtherMethods: true,
  methods: [
    { code: "UPI", label: "UPI", feeType: "PERCENT" as const, feeValue: 1 },
    { code: "NB", label: "Net Banking", feeType: "FLAT" as const, feeValue: 2 },
    { code: "DC", label: "Debit Card", feeType: "FLAT" as const, feeValue: 2 },
    { code: "CC", label: "Credit Card", feeType: "FLAT" as const, feeValue: 2 },
  ],
  onClose: vi.fn(), onLeavePending: vi.fn(), onPaid: vi.fn(), onCardMethod: vi.fn(),
};

afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllEnvs(); });

it.each(["Google Pay", "Pay using QR", "Other UPI apps", "Net Banking", "Debit Card", "Credit Card"])(
  "defers %s until a validated order is supplied, then launches once", async label => {
    vi.stubEnv("VITE_CARD_ENTRY_PREVIEW", "false");
    const prefer = vi.fn();
    const view = render(<PayUsingSheet {...props} onPrefer={prefer} />);
    fireEvent.click(screen.getByRole("button", { name: new RegExp("^(?!Pay with NetBanking).*" + label, "i") }));
    expect(prefer).toHaveBeenCalledTimes(1);
    const choice: PaymentPreference = prefer.mock.calls[0][0];
    view.rerender(<PayUsingSheet {...props} open={false} autoStart={choice} />);
    view.rerender(<PayUsingSheet {...props} autoStart={choice} />);
    expect(start).not.toHaveBeenCalled();
    expect(props.onCardMethod).not.toHaveBeenCalled();
    const resume = () => <PayUsingSheet {...props} orderNumber="validated" autoStart={{...choice}} />;
    view.rerender(resume());
    view.rerender(resume());
    expect(await screen.findByRole("button", { name: new RegExp(label, "i") })).toBeTruthy();
    for (const other of ["Google Pay", "PhonePe", "Pay using QR", "Other UPI apps", "Net Banking",
      "Debit Card", "Credit Card", "Change method", "Switch payment", "Pay with NetBanking"]) {
      if (other !== label) expect(screen.queryByRole("button", { name: new RegExp(other, "i") })).toBeNull();
    }
    if (choice.kind === "gateway") {
      expect(props.onCardMethod).toHaveBeenCalledTimes(1);
      expect(props.onCardMethod.mock.calls[0][0]).toBe(props.methods.find(m => m.label === label)?.code);
      expect(start).not.toHaveBeenCalled();
    } else {
      expect(start).toHaveBeenCalledTimes(1);
      if (choice.kind === "qr") {
        expect(await screen.findByText("upi://pay?pa=fixture")).toBeTruthy();
        expect(launchUrl).not.toHaveBeenCalled();
      } else {
        await waitFor(() => expect(launchUrl).toHaveBeenCalledTimes(1));
        expect(launchUrl).toHaveBeenCalledWith(choice.kind === "app" ? "fixture:" + choice.app.key : "upi://pay?pa=fixture");
      }
    }
  }
);

it("keeps the selected card locked after a hosted return without starting payment again", () => {
  render(<PayUsingSheet {...props} orderNumber="returned" restoredCardPayment lockCardMethod cardMethodCode="DC" />);
  expect(screen.getByRole("button", { name: /Debit Card/i })).toBeDisabled();
  expect(screen.queryByRole("button", { name: /Credit Card|Net Banking|QR|Google Pay/i })).toBeNull();
  expect(props.onCardMethod).not.toHaveBeenCalled();
  expect(start).not.toHaveBeenCalled();
});
