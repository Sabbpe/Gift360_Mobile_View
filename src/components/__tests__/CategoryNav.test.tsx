import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CategoryNav from "@/components/CategoryNav";

vi.mock("@/hooks/useFilterMeta", () => ({
  useFilterMeta: () => ({
    data: { categories: ["Dining", null, 42, ""] },
    isLoading: false,
  }),
}));

vi.mock("@/hooks/useFilteredBrands", () => ({
  useFilteredBrands: () => ({ data: [], isLoading: false }),
}));

describe("CategoryNav", () => {
  it("ignores malformed category entries instead of crashing while sorting", () => {
    render(<CategoryNav />);

    expect(screen.getByRole("button", { name: "Dining" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "null" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "42" })).not.toBeInTheDocument();
  });
});
