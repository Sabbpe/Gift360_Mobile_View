import { useQuery } from "@tanstack/react-query";
import { fetchReferralConfig, REFERRAL_OFF, type ReferralConfig } from "@/api/referralApi";

/**
 * The referral program settings from the server. Off while loading and on any
 * failure, so the offer never shows by mistake. Same ~60s poll as gift reward.
 */
export function useReferralConfig(): ReferralConfig {
  const { data } = useQuery({
    queryKey: ["referral-config"],
    queryFn: fetchReferralConfig,
    staleTime: 60_000,
    retry: false,
    refetchOnMount: true,
    networkMode: "always",
  });
  return data ?? REFERRAL_OFF;
}
