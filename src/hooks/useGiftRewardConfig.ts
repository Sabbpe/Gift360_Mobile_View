import { useQuery } from "@tanstack/react-query";
import { fetchGiftRewardConfig, GIFT_REWARD_OFF, type GiftRewardConfig } from "@/api/giftRewardApi";

/**
 * The gifting reward settings from the server. While loading, and on any failure, this is "off",
 * so the offer is hidden until the server has said it is on.
 */
export function useGiftRewardConfig(): GiftRewardConfig {
  const { data } = useQuery({
    queryKey: ["gift-reward-config"],
    queryFn: fetchGiftRewardConfig,
    staleTime: 60_000,
    retry: false,
    refetchOnMount: true,
    networkMode: "always",
  });
  return data ?? GIFT_REWARD_OFF;
}

/** True when the offer is on and a voucher of this value qualifies. */
export function isGiftRewardEligible(
  config: GiftRewardConfig,
  voucherAmount: string | number | null | undefined,
): boolean {
  if (!config.enabled) return false;
  if (voucherAmount === null || voucherAmount === undefined || voucherAmount === "") return false;
  const amount = Number(voucherAmount);
  return Number.isFinite(amount) && amount >= config.minVoucherValue;
}
