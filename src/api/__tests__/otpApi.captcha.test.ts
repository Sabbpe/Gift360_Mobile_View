import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { registerSendOtp } from "../otpApi";

vi.mock("axios");

describe("registerSendOtp captcha token", () => {
  beforeEach(() => {
    vi.mocked(axios.post).mockReset();
    vi.mocked(axios.post).mockResolvedValue({ data: { success: true, message: "ok" } });
  });

  it("sends captchaToken in the request body when given", async () => {
    await registerSendOtp({ mobileNumber: "9999999999", email: "a@b.com", captchaToken: "tok123" });
    const body = vi.mocked(axios.post).mock.calls[0][1] as Record<string, unknown>;
    expect(body.captchaToken).toBe("tok123");
    expect(body.mobileNumber).toBe("9999999999");
  });

  it("omits captchaToken from the JSON when not given", async () => {
    await registerSendOtp({ mobileNumber: "9999999999", email: "a@b.com" });
    const body = vi.mocked(axios.post).mock.calls[0][1] as Record<string, unknown>;
    expect(JSON.parse(JSON.stringify(body))).not.toHaveProperty("captchaToken");
  });
});
