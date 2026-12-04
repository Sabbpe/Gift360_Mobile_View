import { useQuery } from "@tanstack/react-query";
import ConfiguredImage from "@/components/ConfiguredImage";
import giftRewardBanner from "@/assets/gifting-reward-banner.webp";
import type { GiftRewardConfig } from "@/api/giftRewardApi";
import { brandApi } from "@/lib/valuedesignApi";

export function useReferralReward() {
  const { data } = useQuery({
    queryKey: ["referral-config"],
    queryFn: async () => {
      const { data } = await brandApi.get<{ enabled?: boolean }>("/v1/referral/config");
      return data?.enabled === true;
    },
    staleTime: 60_000,
    retry: false,
  });
  return data === true;
}

export default function AdditionalRewardOffers({ referralEnabled, giftReward }: {
  referralEnabled: boolean;
  giftReward: GiftRewardConfig;
}) {
  return (
    <>
      {referralEnabled && (
        <article className="overflow-hidden rounded-xl border border-purple-100 bg-purple-50 text-[#39235D]">
          <ConfiguredImage
            imageKey="referral-program"
            alt=""
            className="block h-auto w-full"
            loading="lazy"
            decoding="async"
          />
          <div className="p-4">
            <h3 className="text-sm font-bold">Referral Program</h3>
            <p className="mt-1 text-xs">Earn SuperCoins when an eligible new user enters your referral code.</p>
          </div>
        </article>
      )}
      {giftReward.enabled && (
        <article className="overflow-hidden rounded-xl border border-purple-100 bg-purple-50 text-[#39235D]">
          <ConfiguredImage
            imageKey="gifting-reward"
            src={giftRewardBanner}
            alt=""
            className="block h-auto w-full"
            loading="lazy"
            decoding="async"
          />
          <div className="p-4">
            <h3 className="text-sm font-bold">Gifting Reward</h3>
            <p className="mt-1 text-xs">
              Earn +{giftReward.coins} SuperCoins for an eligible voucher gift worth at least ₹{giftReward.minVoucherValue}.
            </p>
          </div>
        </article>
      )}
    </>
  );
}
