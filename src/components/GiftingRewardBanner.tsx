import bannerImage from "@/assets/gifting-reward-banner.webp";
import { useGiftRewardConfig } from "@/hooks/useGiftRewardConfig";

interface GiftingRewardBannerProps {
  className?: string;
}

/**
 * The gifting reward picture, shown inside the gift form. It draws nothing at all unless the server
 * switch (database flag 'gift.reward') is ON.
 */
export default function GiftingRewardBanner({ className = "" }: GiftingRewardBannerProps) {
  const config = useGiftRewardConfig();
  if (!config.enabled) return null;

  return (
    <section
      data-testid="gifting-reward-banner"
      className={`overflow-hidden rounded-xl bg-[#2a1a78] shadow-md ${className}`}
    >
      <img
        src={bannerImage}
        alt={`Send your vouchers as a gift to your loved ones and get +${config.coins} SuperCoins`}
        width={960}
        height={536}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full"
      />
    </section>
  );
}
