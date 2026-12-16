import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ConfiguredImage from "../ConfiguredImage";
import { FALLBACK_IMAGE, getImageUrl } from "@/utils/imageUrl";
import auth from "@/assets/backdrops/auth.png";

const data = vi.hoisted(() => ({} as Record<string, string>));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data }) }));
vi.mock("@/lib/valuedesignApi", () => ({ brandApi: {} }));
afterEach(cleanup);

it.each(["login", "signup"])("uses the local mirror for %s", imageKey => {
  data[imageKey] = "https://drive.google.com/uc?export=view&id=1QzNPy4-GmdsJHPZLUyV2IqEOcq_P3cdw";
  const view = render(<ConfiguredImage imageKey={imageKey} alt="background" />);
  expect(view.getByAltText("background")).toHaveAttribute("src", auth);
});

it("keeps responsive local sources for unknown Drive links", () => {
  data.banner = "https://drive.google.com/uc?id=unknown";
  const view = render(<ConfiguredImage imageKey="banner" alt="banner" src="/small.webp"
    srcSet="/small.webp 480w, /large.webp 800w" />);
  expect(view.getByAltText("banner")).toHaveAttribute("srcset", "/small.webp 480w, /large.webp 800w");
});

it("recovers from a failed remote image and accepts a new selection", () => {
  data.banner = "https://images.gift360.io/missing.png";
  const banner = () => <ConfiguredImage imageKey="banner" alt="banner" src="/local.webp" />;
  const view = render(banner());
  fireEvent.error(view.getByAltText("banner"));
  expect(view.getByAltText("banner")).toHaveAttribute("src", "/local.webp");
  data.banner = "https://images.gift360.io/updated.png";
  view.rerender(banner());
  expect(view.getByAltText("banner")).toHaveAttribute("src", data.banner);
});

it("uses the placeholder for missing Pizza Hut art without replacing updated URLs", () => {
  const featured = "https://www.adivaha.com/gift-card/images/pizzahutcard_01.png";
  expect(getImageUrl({ Images: { featured } })).toBe(FALLBACK_IMAGE);
  expect(getImageUrl({ Images: { featured: "/new.png" } })).toBe("/new.png");
});
