import ConfiguredImage from "@/components/ConfiguredImage";

type BackdropPage = "login" | "signup" | "home" | "orders" | "categories" | "brands";

export default function PageBackdrop({
  page,
  fallback,
}: {
  page: BackdropPage;
  fallback?: string;
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[#f3f5f9]">
      <ConfiguredImage
        imageKey={page}
        src={fallback}
        alt=""
        decoding="async"
        className="h-full w-full object-cover object-top"
      />
    </div>
  );
}
