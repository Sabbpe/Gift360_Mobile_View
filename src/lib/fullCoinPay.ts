// "Pay with SuperCoins": a voucher whose brand allows 100% SuperCoin payment
// (giftvouchers_brands.supercoin_share_percent = 100) can be bought with coins
// alone from the payment sheet. Without this the sheet shows "Pay ₹0.00",
// disabled, and the customer is stuck.
//
// Everything is decided by the database: the brand's share (100 = allowed) and
// the brand's own supercoin_multiplier (coin price).
// To stop it for a brand, set its supercoin_share_percent below 100.

/**
 * The brand's multiplier (coins per Rs 1) as the whole percent the server uses,
 * e.g. 1.35 -> 35. Null when it is not a whole percent or is below 1, in which
 * case the server will not price it per brand and the button must not show.
 */
export const percentFromMultiplier = (multiplier: number): number | null => {
  if (!Number.isFinite(multiplier) || multiplier < 1) return null;
  const pct = Number(((multiplier - 1) * 100).toFixed(6));
  return Number.isInteger(pct) ? pct : null;
};

/** Coins the server will ask for: ceil(price x (1 + surcharge%/100)). */
export const fullCoinsRequired = (price: number, surchargePercent: number): number =>
  Math.ceil(Number((price * (1 + surchargePercent / 100)).toFixed(6)));

export interface FullCoinPayInput {
  /** Brand's SuperCoin share percent from the database; null when the brand has no rule. */
  sharePercent: number | null;
  /** Cash left to pay after wallet and coins, before any fee. */
  cashDue: number;
  /** Wallet money already taken off the price. */
  walletDeduction: number;
  /** Coins needed to cover the whole price (brand multiplier). */
  requiredCoins: number;
  /** Customer's coin balance. */
  balance: number;
}

/** True only for a 100%-share brand when the customer's coins cover the whole price. */
export const canPayFullWithCoins = (i: FullCoinPayInput): boolean =>
  i.sharePercent !== null &&
  i.sharePercent >= 100 &&
  i.walletDeduction <= 0 &&
  i.cashDue <= 0.009 &&
  i.requiredCoins > 0 &&
  i.balance >= i.requiredCoins;
