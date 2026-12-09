import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MyOrders from "../MyOrders";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("@/lib/valuedesignApi", () => ({ brandApi: { post } }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuthContext: () => ({ isAuthenticated: true, user: { clientId: "fixture-owner" } }),
}));
vi.mock("@/components/Header", () => ({ default: () => null }));
vi.mock("@/components/Footer", () => ({ default: () => null }));
vi.mock("@/components/MobileBottomNav", () => ({ default: () => null }));
vi.mock("@/components/PageBackdrop", () => ({ default: () => null }));

afterEach(() => {
  vi.useRealTimers();
  post.mockReset();
});

it("moves the same paid UAE order from Pending to Success and stops polling", async () => {
  vi.useFakeTimers();
  let state = "GCC_PROCESSING";
  post.mockImplementation(async (_url: string, request: { type: string }) => ({
    data: {
      orders: request.type === "GCC_QUOTE" ? [{
        order_number: "fixture-order",
        status: "PAID",
        items: [{ meta: { brand_name: "LuLu fixture" }, provider_status: state }],
      }] : [],
    },
  }));

  await act(async () => { render(<MyOrders />); });
  fireEvent.click(screen.getByRole("button", { name: /Pending 1/i }));
  expect(screen.getByText("Voucher Processing")).toBeTruthy();
  expect(screen.queryByText("Pay Now")).toBeNull();

  state = "COMPLETE";
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  fireEvent.click(screen.getByRole("button", { name: /Success 1/i }));
  expect(screen.getByText("LuLu fixture")).toBeTruthy();
  expect(screen.getByText("Vouchers Issued")).toBeTruthy();
  expect(post).toHaveBeenCalledTimes(6);
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  expect(post).toHaveBeenCalledTimes(6);
});
