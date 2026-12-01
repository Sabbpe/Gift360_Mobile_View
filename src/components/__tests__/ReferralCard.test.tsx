import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";

const state = vi.hoisted(() => ({
  config: {
    enabled: true,
    coins: 10,
    monthlyCap: 10,
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.gift360.gift360",
  },
}));

vi.mock("@/hooks/useReferralConfig", () => ({ useReferralConfig: () => state.config }));
vi.mock("@/api/referralApi", () => ({
  fetchMyReferralCode: vi.fn(async () => ({
    code: "K7M2QX4P",
    shareUrl:
      "https://play.google.com/store/apps/details?id=com.gift360.gift360&referrer=ref%3DK7M2QX4P",
  })),
  validateReferralCode: vi.fn(async (code: string) => code === "K7M2QX4P"),
}));

import ReferralCard from "../ReferralCard";
import ReferralCodeField from "../ReferralCodeField";

function FieldHarness() {
  const [value, setValue] = useState("");
  return <ReferralCodeField enabled value={value} onChange={setValue} />;
}

beforeEach(() => {
  state.config = {
    enabled: true,
    coins: 10,
    monthlyCap: 10,
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.gift360.gift360",
  };
});

describe("referral card", () => {
  it("shows the code and the copy/share actions", async () => {
    render(<ReferralCard />);
    expect(await screen.findByTestId("referral-code")).toHaveTextContent("K7M2QX4P");
    expect(screen.getByRole("button", { name: /copy referral code/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /share gift360 app/i })).toBeInTheDocument();
  });

  it("renders nothing while the program is off", () => {
    state.config = { ...state.config, enabled: false };
    const { container } = render(<ReferralCard />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("referral code field on sign-in / sign-up", () => {
  it("is hidden while the program is off", () => {
    const { container } = render(
      <ReferralCodeField enabled={false} value="" onChange={() => {}} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("opens on demand and validates the code", async () => {
    render(<FieldHarness />);
    fireEvent.click(screen.getByRole("button", { name: /have a referral code/i }));
    const input = screen.getByPlaceholderText(/enter referral code/i);
    fireEvent.change(input, { target: { value: "k7m2qx4p" } });
    fireEvent.blur(input);
    expect(await screen.findByText(/referral code applied/i)).toBeInTheDocument();
  });
});
