import { brandApi } from "@/lib/valuedesignApi";

export interface PromoFeatures {
  instagramReelEnabled: boolean;
  quizEnabled: boolean;
}

export const PROMO_FEATURES_OFF: PromoFeatures = {
  instagramReelEnabled: false,
  quizEnabled: false,
};

/** Returns only explicitly enabled offers; malformed responses fail closed. */
export const fetchPromoFeatures = async (): Promise<PromoFeatures> => {
  const res = await brandApi.get("/v1/promo-features/config");
  const data = res?.data;
  if (!data || typeof data !== "object") return PROMO_FEATURES_OFF;
  return {
    instagramReelEnabled: data.instagramReelEnabled === true,
    quizEnabled: data.quizEnabled === true,
  };
};
