import type { ChangeEvent } from "react";

export const phoneCountries = [
  { code: "IN", label: "India", dialCode: "+91", flag: "🇮🇳" },
  { code: "AE", label: "United Arab Emirates", dialCode: "+971", flag: "🇦🇪" },
  { code: "OM", label: "Oman", dialCode: "+968", flag: "🇴🇲" },
  { code: "SA", label: "Saudi Arabia", dialCode: "+966", flag: "🇸🇦" },
] as const;

export type PhoneCountryCode = (typeof phoneCountries)[number]["code"];

export const GCC_PHONE_OTP_UNAVAILABLE =
  "Phone OTP is supported for India (+91) only. GCC phone verification is not configured.";

export function isPhoneOtpSupported(_country: PhoneCountryCode) {
  return true;
}

function isPhoneCountryCode(value: string): value is PhoneCountryCode {
  return phoneCountries.some((country) => country.code === value);
}

export default function PhoneCountrySelect({
  value,
  onChange,
  disabled = false,
}: {
  value: PhoneCountryCode;
  onChange: (country: PhoneCountryCode) => void;
  disabled?: boolean;
}) {
  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const country = event.currentTarget.value;
    if (isPhoneCountryCode(country)) onChange(country);
  };

  return (
    <select
      aria-label="Phone country code"
      value={value}
      onChange={handleChange}
      disabled={disabled}
      className="h-9 max-w-[150px] shrink-0 border-r border-[#EBEBEB] bg-[#F7F7FA] px-2 text-[12px] font-medium text-black outline-none"
    >
      {phoneCountries.map((country) => (
        <option key={country.code} value={country.code}>
          {country.flag} {country.label} ({country.dialCode})
        </option>
      ))}
    </select>
  );
}
