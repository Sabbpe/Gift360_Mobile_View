import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PhoneCountrySelect, {
  isPhoneOtpSupported,
  type PhoneCountryCode,
} from "@/components/PhoneCountrySelect";

describe("PhoneCountrySelect", () => {
  it("shows India and UAE calling codes and reports a selected country", () => {
    const onChange = vi.fn<(country: PhoneCountryCode) => void>();
    render(<PhoneCountrySelect value="IN" onChange={onChange} />);

    const select = screen.getByRole("combobox", { name: "Phone country code" });
    expect(select).toHaveDisplayValue("🇮🇳 India (+91)");
    expect(screen.getByRole("option", { name: "🇦🇪 United Arab Emirates (+971)" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "🇴🇲 Oman (+968)" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "🇸🇦 Saudi Arabia (+966)" })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: "AE" } });
    expect(onChange).toHaveBeenCalledWith("AE");
  });

  it("allows OTP for all configured country codes", () => {
    expect(isPhoneOtpSupported("IN")).toBe(true);
    expect(isPhoneOtpSupported("AE")).toBe(true);
    expect(isPhoneOtpSupported("OM")).toBe(true);
    expect(isPhoneOtpSupported("SA")).toBe(true);
  });
});
