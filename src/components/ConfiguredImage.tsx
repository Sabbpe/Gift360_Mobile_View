import { useState, type ImgHTMLAttributes } from "react";
import { useQuery } from "@tanstack/react-query";
import { brandApi } from "@/lib/valuedesignApi";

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
  const small = data?.[imageKey]?.trim();
  const wide = wideImageKey ? data?.[wideImageKey]?.trim() : undefined;
  const remoteSmall = small?.startsWith("https://") ? small : undefined;
  const remoteWide = wide?.startsWith("https://") ? wide : undefined;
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
