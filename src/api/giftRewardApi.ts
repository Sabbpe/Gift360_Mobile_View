import { brandApi } from "@/lib/valuedesignApi";

export interface GiftRewardConfig {
  enabled: boolean;
  coins: number;
  minVoucherValue: number;
  monthlyCap: number;
}

/** "Off": nothing about the gifting reward is shown. */
export const GIFT_REWARD_OFF: GiftRewardConfig = {
  enabled: false,
  coins: 0,
  minVoucherValue: 0,
  monthlyCap: 0,
};

/**
 * What the server says about the gifting reward (switched by the database row feature_flags
 * 'gift.reward'). Anything unexpected is treated as off, so the offer never shows by mistake.
 */
export const fetchGiftRewardConfig = async (): Promise<GiftRewardConfig> => {
  const res = await brandApi.get("/v1/gift-reward/config");
  const d: any = res?.data ?? {};
  const coins = Number(d.coins);
  const minVoucherValue = Number(d.minVoucherValue);
  const monthlyCap = Number(d.monthlyCap);
  const valid =
    d.enabled === true &&
    Number.isFinite(coins) && coins > 0 &&
    Number.isFinite(minVoucherValue) && minVoucherValue >= 0;
  return valid
    ? { enabled: true, coins, minVoucherValue, monthlyCap: Number.isFinite(monthlyCap) ? monthlyCap : 0 }
    : GIFT_REWARD_OFF;
};
