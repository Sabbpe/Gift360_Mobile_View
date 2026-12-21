import { useState, type ImgHTMLAttributes } from "react";
import { useQuery } from "@tanstack/react-query";
import { brandApi } from "@/lib/valuedesignApi";

import authAsset from "@/assets/backdrops/auth.png";
import partnerAsset from "@/assets/backdrops/partner.webp";
import walletAsset from "@/assets/backdrops/wallet.webp";
import referralAsset from "@/assets/backdrops/referral.png";
import rewardAsset from "@/assets/backdrops/reward.webp";

// Mirror configured Drive artwork on our own origin. Unknown Drive IDs use the
// component fallback, including the identical bundled 480/800px banner pairs.
const mirroredArtwork = new Map([
  ["1QzNPy4-GmdsJHPZLUyV2IqEOcq_P3cdw", authAsset],
  ["1BEjYWZ4xyPPtQXAwiNV3ueU1gy6Oy81P", partnerAsset],
  ["1vJRBfDWEzJksKD0SO91lPKDcGBtwH_vn", walletAsset],
  ["1kDG4ygk5w_3AK3xV_ynDZnlTlxQgB3lO", referralAsset],
  ["1zp7dVsXt5hNwR2F3ajZ1G7dr5Bl3GSKQ", rewardAsset],
]);

function configuredSource(value?: string) {
  const src = value?.trim();
  if (!src?.startsWith("https://")) return undefined;
  try {
    const url = new URL(src);
    if (url.hostname === "drive.google.com") {
      return mirroredArtwork.get(url.searchParams.get("id") ?? "");
    }
    return src;
  } catch {
    return undefined;
  }
}

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  imageKey: string;
  wideImageKey?: string;
};

export default function ConfiguredImage({ imageKey, wideImageKey, src, srcSet, ...props }: Props) {
  const { data } = useQuery({
    queryKey: ["page-backdrops"],
    queryFn: async () => {
      const response = await brandApi.get<Record<string, string>>("/v1/page-backdrops");
      return response.data;
    },
    staleTime: 60_000,
    retry: false,
  });
  const [failedSelection, setFailedSelection] = useState<string>();
  const remoteSmall = configuredSource(data?.[imageKey]);
  const remoteWide = wideImageKey ? configuredSource(data?.[wideImageKey]) : undefined;
  const remoteSrc = remoteSmall ?? remoteWide;
  const remoteSet = remoteSmall && remoteWide ? `${remoteSmall} 480w, ${remoteWide} 800w` : undefined;
  const selection = remoteSet ?? remoteSrc;
  const useRemote = Boolean(selection && selection !== failedSelection);

  if (!useRemote && !src && !srcSet) return null;
  return (
    <img
      {...props}
      key={useRemote ? selection : src}
      src={useRemote ? remoteSrc : src}
      srcSet={useRemote ? remoteSet : srcSet}
      onError={useRemote ? () => setFailedSelection(selection) : props.onError}
    />
  );
}
