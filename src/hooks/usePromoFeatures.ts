import { useQuery } from "@tanstack/react-query";
import { fetchPromoFeatures, PROMO_FEATURES_OFF } from "@/api/promoFeaturesApi";

/** Reward offers stay hidden until the backend explicitly enables them. */
export function usePromoFeatures() {
  const { data } = useQuery({
    queryKey: ["promo-features"],
    queryFn: fetchPromoFeatures,
    staleTime: 60_000,
    retry: false,
    refetchOnMount: true,
    networkMode: "always",
  });
  return data ?? PROMO_FEATURES_OFF;
}
