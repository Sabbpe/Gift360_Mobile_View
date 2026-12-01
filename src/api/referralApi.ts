import { brandApi } from "@/lib/valuedesignApi";

export interface ReferralConfig {
  enabled: boolean;
  coins: number;
  monthlyCap: number;
  playStoreUrl: string;
}

export const REFERRAL_OFF: ReferralConfig = {
  enabled: false,
  coins: 0,
  monthlyCap: 0,
  playStoreUrl: "",
};

/**
 * What the server says about the referral program (feature_flags 'referral.reward').
 * Anything unexpected is treated as off, so the offer never shows by mistake.
 */
export const fetchReferralConfig = async (): Promise<ReferralConfig> => {
  const res = await brandApi.get("/v1/referral/config");
  const d: any = res?.data ?? {};
  if (d.enabled !== true) return REFERRAL_OFF;
  return {
    enabled: true,
    coins: Number(d.coins) || 0,
    monthlyCap: Number(d.monthlyCap) || 0,
    playStoreUrl: typeof d.playStoreUrl === "string" ? d.playStoreUrl : "",
  };
};

/** The caller's own share code; generated on first request. Requires login. */
export const fetchMyReferralCode = async (): Promise<{ code: string; shareUrl: string }> => {
  const res = await brandApi.get("/v1/referral/code");
  const d: any = res?.data ?? {};
  return { code: String(d.code ?? ""), shareUrl: String(d.shareUrl ?? "") };
};

/** Public pre-check used by the sign-up form. Fails closed (false) on any error. */
export const validateReferralCode = async (code: string): Promise<boolean> => {
  try {
    const res = await brandApi.get("/v1/referral/validate", { params: { code } });
    return res?.data?.valid === true;
  } catch {
    return false;
  }
};

export interface ClaimReferralResult {
  success: boolean;
  status: string;
  message: string;
}

/**
 * Marks the signed-in user as referred and credits the referrer.
 * `token` is optional: when calling right after login, pass the fresh token.
 */
export const claimReferralCode = async (
  code: string,
  token?: string
): Promise<ClaimReferralResult> => {
  const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
  const res = await brandApi.post("/v1/referral/claim", { code }, config);
  const d: any = res?.data ?? {};
  return {
    success: d.success === true,
    status: String(d.status ?? ""),
    message: String(d.message ?? ""),
  };
};
