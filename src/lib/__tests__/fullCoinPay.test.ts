import { describe, expect, it } from "vitest";
import { canPayFullWithCoins, fullCoinsRequired, percentFromMultiplier, type FullCoinPayInput } from "../fullCoinPay";

const base: FullCoinPayInput = {
  sharePercent: 100,
  cashDue: 0,
  walletDeduction: 0,
  requiredCoins: 68,
  balance: 99,
};

describe("fullCoinsRequired", () => {
  it("matches the server rule ceil(price x (1 + surcharge/100))", () => {
    expect(fullCoinsRequired(50, 35)).toBe(68);
    expect(fullCoinsRequired(100, 25)).toBe(125);
    expect(fullCoinsRequired(100, 0)).toBe(100);
  });
});

describe("percentFromMultiplier", () => {
  it("turns a whole-percent multiplier into the server percent", () => {
    expect(percentFromMultiplier(1.35)).toBe(35);
    expect(percentFromMultiplier(1.25)).toBe(25);
    expect(percentFromMultiplier(1)).toBe(0);
  });
  it("rejects what the server would not price per brand", () => {
    expect(percentFromMultiplier(1.355)).toBeNull();
    expect(percentFromMultiplier(0.9)).toBeNull();
    expect(percentFromMultiplier(NaN)).toBeNull();
  });
});

describe("canPayFullWithCoins", () => {
  it("allows a 100% brand when the balance covers the price", () => {
    expect(canPayFullWithCoins(base)).toBe(true);
  });
  it("refuses brands below 100% or without a rule", () => {
    expect(canPayFullWithCoins({ ...base, sharePercent: 50 })).toBe(false);
    expect(canPayFullWithCoins({ ...base, sharePercent: null })).toBe(false);
  });
  it("refuses when cash is still due or wallet money is used", () => {
    expect(canPayFullWithCoins({ ...base, cashDue: 10 })).toBe(false);
    expect(canPayFullWithCoins({ ...base, walletDeduction: 5 })).toBe(false);
  });
  it("refuses when the balance falls short", () => {
    expect(canPayFullWithCoins({ ...base, balance: 67 })).toBe(false);
  });
  it("refuses a zero price", () => {
    expect(canPayFullWithCoins({ ...base, requiredCoins: 0 })).toBe(false);
  });
});
