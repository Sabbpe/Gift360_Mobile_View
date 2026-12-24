// src/hooks/usePaymentMethodFees.ts
import { useEffect, useState } from "react";
import { fetchPaymentMethodFees, type PaymentMethodFee } from "@/api/brandsApi";

let cache: PaymentMethodFee[] | null = null;
let inflight: Promise<PaymentMethodFee[]> | null = null;

/** Active cash payment methods with their fee, loaded once and cached. */
export const usePaymentMethodFees = () => {
  const [methods, setMethods] = useState<PaymentMethodFee[]>(cache ?? []);
  const [loaded, setLoaded] = useState<boolean>(cache !== null);

  useEffect(() => {
    if (cache) return;
    let cancelled = false;
    inflight = inflight ?? fetchPaymentMethodFees();
    inflight
      .then((list) => {
        cache = list;
        if (!cancelled) {
          setMethods(list);
          setLoaded(true);
        }
      })
      .catch(() => {
        inflight = null;
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { methods, loaded };
};

/**
 * Platform fee for a cash amount: percent (or flat) of the cash payable,
 * rounded half-up to the paisa -- same rule as the backend, which is the
 * authority and recomputes it. Zero when there is no cash to pay.
 */
export const computeMethodFee = (method: PaymentMethodFee | undefined, cashAmount: number): number => {
  if (!method || !(cashAmount > 0)) return 0;
  cashAmount = Math.round(cashAmount * 100) / 100;
  const paise =
    method.feeType === "FLAT"
      ? Math.round(method.feeValue * 100)
      : Math.floor((cashAmount * 100 * method.feeValue) / 100 + 0.5 + 1e-9);
  return paise / 100;
};

/** GST on the platform fee (India): the fee is GST-exclusive, 18% is added on top. */
export const PLATFORM_FEE_GST_RATE = 0.18;

/** GST on the platform fee, rounded half-up to the paisa (matches backend PlatformFeeGst.totalGst). */
export const computePlatformFeeGst = (fee: number): number => {
  if (!(fee > 0)) return 0;
  return Math.round(fee * PLATFORM_FEE_GST_RATE * 100) / 100;
};

/** Total payable: cash + platform fee + 18% GST on the fee (the backend is authoritative). */
export const computePayableWithFee = (cashAmount: number, fee: number): number => {
  const cash = Math.max(0, Math.round(cashAmount * 100) / 100);
  const safeFee = fee > 0 ? fee : 0;
  return Math.round((cash + safeFee + computePlatformFeeGst(safeFee)) * 100) / 100;
};

/**
 * CGST 9% + SGST 9% split of the GST on the platform fee — same split the
 * backend puts on the purchase invoice (total GST halved, remainder to SGST).
 */
export const computePlatformFeeGstSplit = (
  fee: number,
): { cgst: number; sgst: number; total: number } => {
  const total = computePlatformFeeGst(fee);
  if (!(total > 0)) return { cgst: 0, sgst: 0, total: 0 };
  const cgst = Math.round(total * 50) / 100;
  const sgst = Math.round((total - cgst) * 100) / 100;
  return { cgst, sgst, total };
};
