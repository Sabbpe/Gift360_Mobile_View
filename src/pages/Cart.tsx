// pages/CartPage.tsx - Complete responsive implementation
import { Link, useLocation, useSearch } from "wouter";
import GccSitCart from "@/components/GccSitCart";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuthContext } from "@/contexts/AuthContext";
import { useCatalogueMarket } from "@/lib/catalogueMarket";
import { useCreateOrder } from "@/hooks/useCreateOrder";
import { useInitiatePayment } from "@/hooks/useInitiatePayment";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Trash2, ShoppingBag, Ticket, CreditCard, CalendarDays, Loader2, Sparkles, Check, Clock } from "lucide-react";
import { useExternalScript } from "@/hooks/useExternalScript";
import { fetchPlatformFeeConfig } from "@/api/brandsApi";
import { usePaymentMethodFees, computeMethodFee } from "@/hooks/usePaymentMethodFees";
import { useSuperCoinEarnEstimate } from "@/hooks/useSuperCoinEarnEstimate";
import PayUsingSheet, { preferenceLabel, type PaymentPreference, type ValidatedPayment } from "@/components/PayUsingSheet";
import { inlineCardCheckoutUrl } from "@/components/InlineCardCheckout";
import PayUsingField, { payMethodSubtext } from "@/components/PayUsingField";
import { trackEvent } from "@/lib/analytics";
import { useBackendPaymentInitiation } from "@/hooks/useBackendPaymentInitiation";
import { useFetchWallet } from "@/hooks/useFetchWallet";
import { useStoredSuperCoinBalance } from "@/hooks/useStoredSuperCoinBalance";

import { easebuzzPaymentModes, isUpiPaymentMethod } from "@/lib/paymentModes";
import { fetchOrderDetails } from "@/api/orderApi";
import { Wallet } from "lucide-react";
import MobileBottomNav from "@/components/MobileBottomNav";
import { useValidateOrder } from "@/hooks/useValidateOrder";
import { encrypt } from "@/utils/encryption";
import { useCart } from "@/hooks/useCart";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useEasebuzzScript } from "@/hooks/useEasebuzzScript";
import { useEasebuzzInitiatePayment } from "@/hooks/useEasebuzzInitiatePayment";
import { useValidateCoupon } from "@/hooks/useValidateCoupon";
import { CouponValidationError } from "@/api/couponApi";
import PaymentDetailsSheet from "@/components/PaymentDetailsSheet";
import PaymentFlowSheet from "@/components/PaymentFlowSheet";
import SuperCoinStatusCard from "@/components/SuperCoinStatusCard";
import SuperCoinOTPModal, {
  type SuperCoinHoldContext,
} from "@/components/SuperCoinOTPModal";
import SuperCoinRedeemedModal from "@/components/SuperCoinRedeemedModal";
import { canPayFullWithCoins, fullCoinsRequired, percentFromMultiplier } from "@/lib/fullCoinPay";
import {
  burnSuperCoinOrder,
  cancelSuperCoinHold,
  normalizeMobileToE164,
  fetchSuperCoinConfig,
  fetchSuperCoinBrandShares,
} from "@/api/supercoinApi";
import { brandApi } from "@/lib/valuedesignApi";
import { getImageUrl, FALLBACK_IMAGE } from "@/utils/imageUrl";
import superCoinIcon from "@/assets/SuperCOin-removebg-preview.png";
import { isSuperCoinExcluded } from "@/lib/supercoin-excluded-brands";
import { isOrderTamperingSignal } from "@/lib/orderSecurity";
import { ConsentConfirmDialog } from "@/components/ConsentControls";
import { requireC1Consent } from "@/components/ConsentNoticeStep";
import { CONSENT_TEXTS, hasLocalGrant, recordConsent, recordConsentQuietly } from "@/lib/consent";
import { useConsentState } from "@/hooks/useConsentState";
// import {
//   getRewardStatus,
//   type QuizRewardStatus,
// } from "@/api/rewardApi";

const FALLBACK = FALLBACK_IMAGE;
const COUPON_RESERVATION_MAP_KEY = "couponReservationByOrder";
const SUPERCOIN_HOLD_MAP_KEY = "superCoinHoldByOrder";
const SUPERCOIN_ACTIVE_HOLD_KEY = "superCoinActiveHold";
const MAX_QUANTITY_PER_ITEM = 3;

type SuperCoinCountdownState = {
  display: string;
  minutes: string;
  seconds: string;
  expired: boolean;
};

// Image validation function
async function validateImage(url: string): Promise<string> {
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(url);
      img.onerror = () => reject();
      img.src = url;
      setTimeout(() => reject(), 5000);
    });
  } catch {
    return FALLBACK;
  }
}

// Component to handle image loading
function CartItemImage({ src, alt }: { src?: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(FALLBACK);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadImage() {
      if (!src || src === FALLBACK) {
        setIsLoading(false);
        return;
      }

      try {
        const validatedUrl = await validateImage(src);
        if (isMounted) setImgSrc(validatedUrl);
      } catch {
        if (isMounted) setImgSrc(FALLBACK);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadImage();
    return () => {
      isMounted = false;
    };
  }, [src]);

  return (
    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
      {isLoading ? (
        <div className="animate-pulse bg-neutral-200 dark:bg-neutral-600 w-full h-full" />
      ) : (
        <img loading="lazy" decoding="async"
          src={imgSrc}
          alt={alt}
          className="w-full h-full object-contain p-2"
          onError={() => setImgSrc(FALLBACK)}
        />
      )}
    </div>
  );
}

const getGuestCartCount = (): number => {
  try {
    const stored = localStorage.getItem("guestCart");
    if (!stored) return 0;
    const items = JSON.parse(stored) as Array<{ quantity: number }>;
    return items.reduce((sum, item) => sum + item.quantity, 0);
  } catch {
    return 0;
  }
};

const getOrderItemImage = (item: any): string => {
  return getImageUrl(item) || FALLBACK;
};

const mapVoucherOrder = (order: any) => {
  const mappedItems = Array.isArray(order?.items)
    ? order.items.map((item: any) => {
        const groups = Array.isArray(item?.gift_voucher_item_coupon_details)
          ? item.gift_voucher_item_coupon_details
          : [];
        const coupons = groups.map((group: any) => ({
          coupon_id: group?.coupon_id || "",
          vd_raw_response: {
            brand_details: [
              {
                product_name: item?.meta?.brand_name || "",
                items: Array.isArray(group?.items) ? group.items : [],
              },
            ],
          },
        }));

        return { ...item, coupons, meta: item?.meta || {} };
      })
    : [];

  return {
    ...order,
    items: mappedItems,
    total_amount: Number(
      order?.pricing?.final_payable ??
        order?.pricing?.subtotal ??
        order?.total_amount ??
        0
    ),
  };
};

/**
 * Computes a cart item's cashback contribution — mirrors
 * GiftcardOrderService.validateAndRecomputeItems exactly:
 *   itemCashback = round(lineTotal * pct / 100, 4 decimals, HALF_UP)
 *
 * Done with exact integer arithmetic rather than float math, because a
 * float-based rounding step (even one that goes through toFixed/string
 * conversion) can't actually escape IEEE-754 double representation error —
 * e.g. the literal 1.005 is truly stored as 1.00499999999999989..., so
 * *any* path that re-parses it back into a JS number will round it down,
 * regardless of how many decimal places you print along the way. Working
 * entirely in integers (paise, basis points) sidesteps that class of bug
 * rather than trying to detect and correct for it after the fact.
 *
 * Assumes lineTotal and pct each have at most 2 decimal digits, which
 * matches how currency amounts and configured cashback % are actually
 * stored — if a brand's discount is ever configured with 3+ decimal
 * digits (e.g. "6.125"), this rounds pct to 2dp first, same as the
 * precision the rest of this checkout flow already treats % at.
 * Returns the item's cashback value in scale-4 integer units (i.e.
 * divide by 10000 to get rupees).
 */
function itemCashbackScale4(lineTotal: number, pct: number): number {
  const lineTotalPaise = Math.round(lineTotal * 100);
  const pctBasis = Math.round(pct * 100);
  const product = lineTotalPaise * pctBasis; // exact integer
  const q = Math.floor(product / 100);
  const r = product % 100;
  return r * 2 >= 100 ? q + 1 : q; // HALF_UP tie-break, exact
}

/**
 * Mirrors GiftcardOrderService.validateWalletAmount's final step:
 *   maxWalletAllowed = min(round(cashbackValue * redeemPercent / 100, 2, HALF_UP), maxRedeemAmount)
 * cashbackValueScale4 is the sum of itemCashbackScale4(...) across the
 * cart. Returns the cap in whole paise (divide by 100 for rupees).
 */
function walletCapPaise(
  cashbackValueScale4: number,
  redeemPercent: number,
  maxRedeemAmount: number
): number {
  const product = cashbackValueScale4 * redeemPercent; // exact integer
  const q = Math.floor(product / 10000);
  const r = product % 10000;
  const percentOfCashbackPaise = r * 2 >= 10000 ? q + 1 : q; // HALF_UP, exact
  const maxRedeemPaise = Math.round(maxRedeemAmount * 100);
  return Math.min(percentOfCashbackPaise, maxRedeemPaise);
}

export default function Cart() {
  const search = new URLSearchParams(useSearch());
  const { isAuthenticated, user } = useAuthContext();
  const market = useCatalogueMarket();
  if ((market !== "IN" || search.get("gcc") === "1") && isAuthenticated && user?.clientId) {
    return <GccSitCart key={`${user.clientId}/${market}`} clientId={user.clientId}
      country={market !== "IN" ? market : undefined} review={search.get("review") ?? undefined} />;
  }
  if (market !== "IN" || search.get("gcc") === "1") return <><Header /><main className="p-6"><Link href="/login?redirect=/cart">Sign in to view your regional cart</Link></main></>;
  return <IndiaCart />;
}

function IndiaCart() {
  const { user, isAuthenticated } = useAuthContext();
  const guestCartCount = !isAuthenticated ? getGuestCartCount() : 0;
  const { hasConsent, isLoading: consentsLoading } = useConsentState();

  // Platform fee percent/max, fetched from the DB-configurable backend
  // endpoint so an admin can change these values without any redeploy.
  // Sensible defaults used only until the fetch resolves.
  const [platformFeeConfig, setPlatformFeeConfig] = useState({
    feePercent: 0.02,
    feeMax: 20,
    feePercentCash: 0.02,
    feeMaxCash: 20,
  });
  useEffect(() => {
    fetchPlatformFeeConfig()
      .then(setPlatformFeeConfig)
      .catch(() => {
        // Keep the defaults above on failure -- never block checkout
      });
  }, []);

  const {
    cart,
    isLoading: cartLoading,
    isError: cartError,
    updateQuantity,
    removeFromCart,
    refetch: refreshCart,
    generateOrderRequest,
  } = useCart(user?.clientId);
  const createOrderMutation = useCreateOrder();
  const paymentMutation = useInitiatePayment();
  const validateOrderMutation = useValidateOrder();
  const backendPaymentMutation = useBackendPaymentInitiation();
  const { methods: paymentMethods, loaded: paymentMethodsLoaded } = usePaymentMethodFees();
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("UPI");

  const easebuzzPaymentMutation = useEasebuzzInitiatePayment();

  const scriptStatus = useExternalScript(import.meta.env.VITE_ATOM_SCRIPT_URL);
  const easebuzzScriptStatus = useEasebuzzScript();

  const { toast } = useToast();
  const [location, setLocation] = useLocation();
  const autoPayTriggeredRef = useRef(false);
  const [voucherOrders, setVoucherOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);

  const [itemToDelete, setItemToDelete] = useState<{
    itemId: string;
    brandName: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<"cart" | "voucher">("cart");
  const [sheetBrandId, setSheetBrandId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetAmount, setSheetAmount] = useState<number | undefined>(undefined);
  const [sheetQuantity, setSheetQuantity] = useState<number | undefined>(undefined);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  // Juspay UPI-intent gateway (new); Easebuzz path below stays untouched.
  const [payUsingOrder, setPayUsingOrder] = useState<ValidatedPayment | null>(null);
  const [choosingPreference, setChoosingPreference] = useState(false);
  const [preferredPayment, setPreferredPayment] = useState<PaymentPreference>();
  // const [pendingQuizReward, setPendingQuizReward] = useState<QuizRewardStatus | null>(null);
  // const [quizRewardSecondsLeft, setQuizRewardSecondsLeft] = useState(0);

  /*
  useEffect(() => {
    if (!user?.clientId) {
      setPendingQuizReward(null);
      return;
    }

    let active = true;
    getRewardStatus(user.clientId)
      .then((reward) => {
        if (!active) return;
        const stillRedeemable = reward.status === "PENDING"
          && !!reward.publicId
          && !!reward.expiresAt
          && new Date(reward.expiresAt).getTime() > Date.now();
        setPendingQuizReward(stillRedeemable ? reward : null);
      })
      .catch((error) => {
        console.warn("Could not load pending Dussehra quiz reward", error);
        if (active) setPendingQuizReward(null);
      });

    return () => {
      active = false;
    };
  }, [user?.clientId]);

  useEffect(() => {
    const expiresAt = pendingQuizReward?.expiresAt;
    if (!expiresAt) return;
    const updateCountdown = () => setQuizRewardSecondsLeft(
      Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000))
    );
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 250);
    return () => window.clearInterval(timer);
  }, [pendingQuizReward?.expiresAt]);
  */

  // NEW: Wallet feature
  const [useWalletBalance, setUseWalletBalance] = useState(false);
  const [earnCashback, setEarnCashback] = useState(true);
  const [rewardMode, setRewardMode] = useState<'cashbackWallet' | 'superCoins'>(() => {
  try {
    return sessionStorage.getItem('gift360.cartRewardMode') === 'superCoins' ? 'superCoins' : 'cashbackWallet';
  } catch {
    return 'cashbackWallet';
  }
});

useEffect(() => {
  try { sessionStorage.removeItem('gift360.cartRewardMode'); } catch { /* ignore */ }
}, []);
  const [superCoinState, setSuperCoinState] = useState({
    enabled: false,
    eligible: false,
    balance: 0,
  });
  const [superCoinOTPModalOpen, setSuperCoinOTPModalOpen] = useState(false);
  const [superCoinAuthorized, setSuperCoinAuthorized] = useState(false);
  // Live-configurable cap percent (sabbpe.supercoin.cap-percent), fetched
  // from the backend so this stays in sync with the real enforced value
  // without needing a frontend redeploy. 20 is only the fallback used
  // before the fetch resolves (or if it fails) -- matches the backend's
  // own @Value default for the same property.
  const [superCoinCapPercent, setSuperCoinCapPercent] = useState(20);
  useEffect(() => {
    fetchSuperCoinConfig()
      .then((config) => {
        if (typeof config.capPercent === "number" && config.capPercent > 0) {
          setSuperCoinCapPercent(config.capPercent);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch SuperCoin config, using fallback cap:", err);
      });
  }, []);
  // Per-brand SuperCoin share (V51): the most of the price payable in SuperCoins in SuperCoin mode.
  // 0 = no SuperCoin mode for the brand; 1..99 = that percent; no entry = global cap + built-in exclusion list.
  const [brandShareMap, setBrandShareMap] = useState<Record<string, number>>({});
  useEffect(() => {
    fetchSuperCoinBrandShares().then(setBrandShareMap);
  }, []);
  const brandCapShare = (brandId: string): number | null => {
    const share = brandShareMap[brandId];
    // 100 = the whole line may be paid with SuperCoins (all-or-nothing; the
    // backend rejects a partial mix for such lines).
    return typeof share === "number" && share > 0 ? Math.min(share, 100) : null;
  };
  const isScExcluded = (brandId: string, brandName: string): boolean => {
    const share = brandShareMap[brandId];
    return typeof share === "number" && share <= 0 ? true : isSuperCoinExcluded(brandName);
  };
  const [superCoinHoldContext, setSuperCoinHoldContext] = useState<SuperCoinHoldContext | null>(null);
  // User-chosen coin count for the hold (1..min(balance, 20% cap in coins)).
  // 0 = not yet resolved; the clamp effect below defaults it to the max.
  const [selectedSCCoins, setSelectedSCCoins] = useState(0);
  // Pay flow: Buy Now opens the pay-mode sheet; Pay asks about SuperCoins first.
  const [payOpen, setPayOpen] = useState(false);
  const [scPromptOpen, setScPromptOpen] = useState(false);

  // DPDP C3 (spec section 2): every pay entry asks for the unticked checkout
  // acknowledgement first; the order-bound record is written after the order
  // exists (recordC3ForOrder), which is what initiate-payment checks.
  const [c3Acknowledged, setC3Acknowledged] = useState(false);
  const [c3DialogOpen, setC3DialogOpen] = useState(false);
  const c3PendingRef = useRef<(() => void) | null>(null);
  const c3RecordedOrdersRef = useRef<Set<string>>(new Set());

  const requireC3 = (action: () => void) => {
    // Existing users without C1 can view but not buy until they accept
    // (spec section 6) — re-open the notice step instead of paying.
    if (!consentsLoading && !requireC1Consent(hasConsent("C1") || hasLocalGrant("C1"))) {
      return;
    }
    if (c3Acknowledged) {
      action();
      return;
    }
    c3PendingRef.current = action;
    setC3DialogOpen(true);
  };

  const handleC3DialogConfirm = () => {
    setC3Acknowledged(true);
    const action = c3PendingRef.current;
    c3PendingRef.current = null;
    action?.();
  };

  const recordC3ForOrder = async (orderNum: string) => {
    if (!orderNum || c3RecordedOrdersRef.current.has(orderNum)) return;
    await recordConsent("C3", "GRANTED", "checkout", orderNum);
    c3RecordedOrdersRef.current.add(orderNum);
  };
  const [payAfterSC, setPayAfterSC] = useState(false);
  // Post-OTP "redeemed · continue payment in 3…2…1" countdown modal.
  const [scRedeemedOpen, setScRedeemedOpen] = useState(false);
  // Slider dragged to 0 / "pay without coins": keep the preview total honest.
  const [scPreviewOff, setScPreviewOff] = useState(false);
  const superCoinHoldContextRef = useRef<SuperCoinHoldContext | null>(null);
  const paymentInFlightRef = useRef(false);
  const [showSuperCoinRemoveDialog, setShowSuperCoinRemoveDialog] = useState(false);
  const [superCoinOrderNumber, setSuperCoinOrderNumber] = useState("");
  const [superCoinHoldExpiryMs, setSuperCoinHoldExpiryMs] = useState<number | null>(null);
  const [transactionTime, setTransactionTime] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<SuperCoinCountdownState>({
    display: "15:00",
    minutes: "15",
    seconds: "00",
    expired: false,
  });
  const timerRef = useRef<number>(0);
  const { data: walletData } = useFetchWallet(user?.clientId);
const scBalance = useStoredSuperCoinBalance(user?.clientId, user?.mobile);
  const superCoinMerchantWalletId =
    import.meta.env.VITE_SUPERCOIN_MERCHANT_WALLET_ID?.trim() || "";
  const normalizedSuperCoinMobile = useMemo(
    () => normalizeMobileToE164(user?.mobile),
    [user?.mobile]
  );
  const superCoinIdentity = normalizedSuperCoinMobile
    ? {
        identifier: normalizedSuperCoinMobile,
        type: "MOBILE" as const,
      }
    : null;

  const calcCountdown = useCallback((txTime: string) => {
    const startMs = new Date(txTime).getTime();
    const endMs = startMs + 15 * 60 * 1000;
    const now = Date.now();
    const remaining = Math.max(0, endMs - now);
    const minutes = String(Math.floor(remaining / 60000)).padStart(2, "0");
    const seconds = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");
    return { display: `${minutes}:${seconds}`, minutes, seconds, expired: remaining <= 0 };
  }, []);

  useEffect(() => {
    if (!superCoinAuthorized || !transactionTime) return;

    let active = true;
    const tick = () => {
      if (!active) return;
      const next = calcCountdown(transactionTime);
      setCountdown(next);
      if (next.expired) {
        setSuperCoinAuthorized(false);
        clearActiveSuperCoinHold();
        return;
      }
      timerRef.current = window.setTimeout(tick, 1000);
    };
    tick();

    return () => {
      active = false;
      window.clearTimeout(timerRef.current);
    };
  }, [superCoinAuthorized, transactionTime, calcCountdown]);

  // Dependency: rewardMode drives wallet/cashback/supercoin toggles
  useEffect(() => {
    if (rewardMode === 'superCoins') {
      setUseWalletBalance(false);
      setEarnCashback(false);
    } else {
      if (superCoinHoldContextRef.current) {
        cancelSuperCoinHoldIfNeeded();
      }
      setEarnCashback(true);
      setSuperCoinAuthorized(false);
      superCoinHoldContextRef.current = null;
      setSuperCoinHoldContext(null);
      setSuperCoinHoldExpiryMs(null);
      setSuperCoinOTPModalOpen(false);
      setSuperCoinState(prev => ({ ...prev, enabled: false }));
    }
  }, [rewardMode]);

  // Coupon code feature
  const [couponCode, setCouponCode] = useState("");
  const [employeeIdInput, setEmployeeIdInput] = useState("");
  const [corporateIdInput, setCorporateIdInput] = useState("");
  const [checkoutState, setCheckoutState] = useState<CheckoutState>({
    orderId: null,
    orderNumber: null,
    reservationId: null,
    couponCode: "",
    couponApplied: false,
    couponError: null,
    discount: 0,
    finalAmount: null,
    cartSignature: "",
  });
  const [tamperedOrderNumber, setTamperedOrderNumber] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    coupon_id: string;
    reservationId: string;
    discountAmount: number;
    finalAmount: number;
  } | null>(null);
  const validateCouponMutation = useValidateCoupon();

  const normalizedCouponCode = couponCode.trim().toUpperCase();
  const isEmployeeCoupon = normalizedCouponCode.startsWith("EMP") || normalizedCouponCode.startsWith("EMPID");
  const isCorporateCoupon = normalizedCouponCode.startsWith("CORP") || normalizedCouponCode.startsWith("CORPID");
  const couponType = isEmployeeCoupon ? "EMP" : isCorporateCoupon ? "CORP" : "NORMAL";
  const previousCouponType = useRef(couponType);
  const lastCheckoutCartSignatureRef = useRef("");
  const fetchVoucherOrders = useCallback(async () => {
    if (!user?.clientId) {
      setVoucherOrders([]);
      return;
    }

    setOrdersLoading(true);
    try {
      const response = await brandApi.post("/v1/neworders", {
        clientId: user.clientId,
        timeline: 12,
      });
      const rawOrders = Array.isArray(response?.data?.orders)
        ? response.data.orders
        : [];

      setVoucherOrders(
        rawOrders
          .map(mapVoucherOrder)
          .sort(
            (a: any, b: any) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
      );
    } catch (error) {
      console.error("Failed to fetch voucher orders for cart tab", error);
      setVoucherOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [user?.clientId]);

  const purchasedVouchers = useMemo(() => {
    if (!voucherOrders.length) return [];

    return [...voucherOrders]
      .filter((order) => String(order.status || "").toUpperCase() === "PAID")
      .sort((a, b) => {
        const aTime = new Date(a.created_at || a.createdAt || 0).getTime();
        const bTime = new Date(b.created_at || b.createdAt || 0).getTime();
        return bTime - aTime;
      })
      .flatMap((order) =>
        (order.items || []).flatMap((item: any, itemIndex: number) =>
          (item.coupons || []).flatMap((coupon: any, couponIndex: number) =>
            (coupon.vd_raw_response?.brand_details || []).flatMap(
              (brandDetail: any, brandIndex: number) =>
                (brandDetail.items || []).map((voucher: any, voucherIndex: number) => ({
                  itemId: `${order.order_number || order.order_id}-${itemIndex}-${couponIndex}-${brandIndex}-${voucherIndex}`,
                  orderNumber: order.order_number || order.order_id || "N/A",
                  brandName:
                    item?.meta?.brand_name ||
                    brandDetail.product_name ||
                    item?.brandName ||
                    "Voucher",
                  image: getOrderItemImage(item),
                  unitValue:
                    voucher?.balanceTotal ||
                    item?.unitValue ||
                    item?.unit_value ||
                    order.total_amount ||
                    "",
                  cardNumber: voucher?.getCardNo || "",
                  expiryDate: voucher?.getExpiryDate || "",
                  purchasedAt: order.created_at || order.createdAt || "",
                }))
            )
          )
        )
      );
  }, [voucherOrders]);

  useEffect(() => {
    if (activeTab !== "voucher") return;
    fetchVoucherOrders();
  }, [activeTab, fetchVoucherOrders]);

  useEffect(() => {
    if (previousCouponType.current !== couponType) {
      setEmployeeIdInput("");
      setCorporateIdInput("");
      previousCouponType.current = couponType;
    }
  }, [couponType]);

  const isApplyDisabled =
    !couponCode.trim() ||
    validateCouponMutation.isPending ||
    (isEmployeeCoupon && !employeeIdInput.trim()) ||
    (isCorporateCoupon && !corporateIdInput.trim());

  const buildValidateCouponPayload = (orderId: string, code: string) => {
    if (!cart?.items?.length || !user?.clientId) return null;

    const items = cart.items.map((item) => ({
      brandName: item.brandName,
      quantity: item.quantity,
      unitValue: item.unitValue,
    }));

    const subtotal = items.reduce(
      (sum, item) => sum + item.quantity * item.unitValue,
      0
    );

    return {
      couponCode: code.trim(),
      orderId,
      clientId: user.clientId,
      items,
      subtotal,
      fee: 0,
      employeeId:
        code.trim().toUpperCase().startsWith("EMP") ||
        code.trim().toUpperCase().startsWith("EMPID")
          ? employeeIdInput.trim()
          : null,
      corporateId:
        code.trim().toUpperCase().startsWith("CORP") ||
        code.trim().toUpperCase().startsWith("CORPID")
          ? corporateIdInput.trim()
          : null,
      context: null,
    };
  };

  const getNumericValue = (value: unknown) => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const getCartCheckoutSignature = () => {
    if (!cart?.items?.length) return "";
    return cart.items
      .map((item) => `${item.itemId}:${item.quantity}:${item.unitValue}`)
      .sort()
      .join("|");
  };

  useEffect(() => {
    const cartSignature = getCartCheckoutSignature();

    if (!lastCheckoutCartSignatureRef.current) {
      lastCheckoutCartSignatureRef.current = cartSignature;
      setCheckoutState((prev) => ({ ...prev, cartSignature }));
      return;
    }

    if (lastCheckoutCartSignatureRef.current === cartSignature) return;

    lastCheckoutCartSignatureRef.current = cartSignature;
    setCheckoutState((prev) => ({
      ...prev,
      orderId: null,
      orderNumber: null,
      reservationId: null,
      couponApplied: false,
      couponError: null,
      discount: 0,
      finalAmount: null,
      cartSignature,
      couponCode: couponCode.trim(),
    }));
    setAppliedCoupon(null);
  }, [cart, couponCode]);

  const getErrorMessage = (error: unknown, fallbackMessage: string) => {
    if (error && typeof error === "object") {
      if (
        "response" in error &&
        error.response &&
        typeof error.response === "object"
      ) {
        if (
          "data" in error.response &&
          error.response.data &&
          typeof error.response.data === "object" &&
          "message" in error.response.data &&
          typeof error.response.data.message === "string"
        ) {
          return error.response.data.message;
        }

        if (
          "data" in error.response &&
          typeof error.response.data === "string"
        ) {
          return error.response.data;
        }
      }

      if ("message" in error && typeof error.message === "string") {
        return error.message;
      }
    }

    return fallbackMessage;
  };

  const lockTamperedCheckout = (orderNumber?: string) => {
    setTamperedOrderNumber(orderNumber || checkoutState.orderNumber || "");
    setPaymentSheetOpen(false);
    setPayUsingOrder(null);
    setChoosingPreference(false);
    setPayOpen(false);
    setScPromptOpen(false);
    setScRedeemedOpen(false);
    setSuperCoinOTPModalOpen(false);
    setSheetOpen(false);
  };

  const ensureOrder = async () => {
    const cartSignature = getCartCheckoutSignature();

    if (
      checkoutState.orderId &&
      checkoutState.orderNumber &&
      checkoutState.cartSignature === cartSignature
    ) {
      console.log("[ensureOrder] Reusing existing order", {
        orderId: checkoutState.orderId,
        orderNumber: checkoutState.orderNumber,
        cartSignature,
      });
      return {
        orderId: checkoutState.orderId,
        orderNumber: checkoutState.orderNumber,
      };
    }

    const orderRequest = generateOrderRequest();
    if (!orderRequest) {
      throw new Error("Unable to create order. Please try again.");
    }

    const paymentBreakdown = buildPaymentBreakdown(useWalletBalance);
    orderRequest.order.walletUsed = useWalletBalance;
    orderRequest.order.walletAmount = paymentBreakdown.walletDeduction;
    orderRequest.order.earnCashback = earnCashback;

    console.log("[ensureOrder] Creating order request", {
      orderNumber: orderRequest.order.orderNumber,
      totalAmount: orderRequest.order.totalAmount,
      itemCount: orderRequest.items.length,
      cartSignature,
    });

    const orderResponse = await createOrderMutation.mutateAsync(orderRequest);

    if (isOrderTamperingSignal(orderResponse)) {
      lockTamperedCheckout(orderResponse.orderNumber || orderRequest.order.orderNumber);
      throw new Error("The server flagged this order as tampered. Checkout has been stopped.");
    }

    console.log("[ensureOrder] Create order response", {
      orderId: orderResponse.orderId,
      orderNumber: orderResponse.orderNumber,
      status: orderResponse.status,
      message: orderResponse.message,
    });

    setCheckoutState((prev) => ({
      ...prev,
      orderId: orderResponse.orderId,
      orderNumber: orderResponse.orderNumber,
      reservationId: null,
      couponApplied: false,
      couponError: null,
      discount: 0,
      finalAmount: null,
      cartSignature,
    }));

    return {
      orderId: orderResponse.orderId,
      orderNumber: orderResponse.orderNumber,
    };
  };

  const validateAndReserveCoupon = async (
    orderContext: { orderId: string; orderNumber: string },
    source: "apply" | "pay"
  ) => {
    const activeCouponCode = couponCode.trim().toUpperCase();

    setCheckoutState((prev) => ({
      ...prev,
      couponError: null,
    }));

    // If no coupon code and paying, skip validation and return early
    if (!activeCouponCode && source === "pay") {
      console.log("[coupon:pay] No coupon code provided, skipping validation");
      setAppliedCoupon(null);
      setCheckoutState((prev) => ({
        ...prev,
        couponCode: "",
        couponApplied: false,
        couponError: null,
        reservationId: null,
        discount: 0,
        finalAmount: null,
      }));
      return { httpStatus: 200, message: "No coupon applied" };
    }

    const requestPayload = buildValidateCouponPayload(
      orderContext.orderId,
      activeCouponCode
    );

    if (!requestPayload) {
      throw new Error("Unable to validate coupon for current cart.");
    }

    console.log(`[coupon:${source}] validate request`, requestPayload);

    try {
      const data = await validateCouponMutation.mutateAsync(requestPayload);
      const status = data.httpStatus ?? 200;
      const message = data.message || data.httpMessage || "OK";

      console.log(`[coupon:${source}] validate response`, {
        status,
        message,
        data,
      });

      if (!activeCouponCode) {
        setAppliedCoupon(null);
        setCheckoutState((prev) => ({
          ...prev,
          couponCode: "",
          couponApplied: false,
          couponError: null,
          reservationId: null,
          discount: 0,
          finalAmount: null,
        }));
        return data;
      }

      const reservationId: string = (data as any).reservation_id || "";

      const discountValue =
        typeof (data as any).discount === "string"
          ? getNumericValue((data as any).discount)
          : getNumericValue((data as any).discount?.value);
      const couponFinalAmount = getNumericValue((data as any).final_amount);
      const resolvedFinalAmount =
        couponFinalAmount > 0
          ? couponFinalAmount
          : Math.max(0, requestPayload.subtotal + requestPayload.fee - discountValue);

      setAppliedCoupon({
        code: activeCouponCode,
        coupon_id: String((data as any).coupon_id || ""),
        reservationId: reservationId || "",
        discountAmount: discountValue,
        finalAmount: resolvedFinalAmount,
      });

      setCheckoutState((prev) => ({
        ...prev,
        couponCode: activeCouponCode,
        couponApplied: true,
        couponError: null,
        reservationId,
        discount: discountValue,
        finalAmount: resolvedFinalAmount,
      }));

      if (reservationId) {
        saveReservationIdForOrder(orderContext.orderNumber, reservationId);
      }

      if (source === "apply") {
        toast({
          title: "Coupon applied",
          description: String((data as any).message || "Coupon applied successfully."),
        });
      }

      return data;
    } catch (error) {
      if (error instanceof CouponValidationError) {
        console.error(`[coupon:${source}] validate failed`, {
          status: error.status,
          message: error.message,
          data: error.data,
        });
      } else {
        console.error(`[coupon:${source}] validate failed`, error);
      }

      setCheckoutState((prev) => ({
        ...prev,
        couponApplied: false,
        couponError: getErrorMessage(error, "Coupon validation failed."),
        reservationId: null,
        discount: 0,
        finalAmount: null,
      }));
      setAppliedCoupon(null);
      throw error;
    }
  };

  const saveReservationIdForOrder = (orderNumber: string, reservationId: string) => {
    try {
      const raw = sessionStorage.getItem(COUPON_RESERVATION_MAP_KEY);
      const current = raw ? (JSON.parse(raw) as Record<string, string>) : {};
      current[orderNumber] = reservationId;
      sessionStorage.setItem(COUPON_RESERVATION_MAP_KEY, JSON.stringify(current));
    } catch (error) {
      console.warn("Failed to persist coupon reservation mapping", error);
    }
  };

  const saveSuperCoinHoldForOrder = (
    orderNumber: string,
    holdContext: SuperCoinHoldContext
  ) => {
    try {
      const raw = sessionStorage.getItem(SUPERCOIN_HOLD_MAP_KEY);
      const current = raw ? (JSON.parse(raw) as Record<string, SuperCoinHoldContext>) : {};
      current[orderNumber] = holdContext;
      sessionStorage.setItem(SUPERCOIN_HOLD_MAP_KEY, JSON.stringify(current));
    } catch (error) {
      console.warn("Failed to persist SuperCoin hold mapping", error);
    }
  };

  const getSuperCoinHoldForOrder = (orderNumber: string): SuperCoinHoldContext | null => {
    try {
      const raw = sessionStorage.getItem(SUPERCOIN_HOLD_MAP_KEY);
      if (!raw) return null;
      const current = JSON.parse(raw) as Record<string, SuperCoinHoldContext>;
      return current[orderNumber] || null;
    } catch (error) {
      console.warn("Failed to read SuperCoin hold mapping", error);
      return null;
    }
  };

  const clearSuperCoinHoldForOrder = (orderNumber: string) => {
    try {
      const raw = sessionStorage.getItem(SUPERCOIN_HOLD_MAP_KEY);
      if (!raw) return;
      const current = JSON.parse(raw) as Record<string, SuperCoinHoldContext>;
      delete current[orderNumber];
      sessionStorage.setItem(SUPERCOIN_HOLD_MAP_KEY, JSON.stringify(current));
    } catch (error) {
      console.warn("Failed to clear SuperCoin hold mapping", error);
    }
  };

  const saveActiveSuperCoinHold = (holdContext: SuperCoinHoldContext) => {
    try {
      sessionStorage.setItem(SUPERCOIN_ACTIVE_HOLD_KEY, JSON.stringify(holdContext));
    } catch {}
  };

  const loadActiveSuperCoinHold = (): SuperCoinHoldContext | null => {
    try {
      const raw = sessionStorage.getItem(SUPERCOIN_ACTIVE_HOLD_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as SuperCoinHoldContext;
    } catch {
      return null;
    }
  };

  const clearActiveSuperCoinHold = () => {
    try {
      sessionStorage.removeItem(SUPERCOIN_ACTIVE_HOLD_KEY);
    } catch {}
  };

  useEffect(() => {
    const holdData = loadActiveSuperCoinHold();
    if (!holdData) return;

    const expiryMs =
      holdData.stampExpiry ??
      (holdData.transactionTime
        ? new Date(holdData.transactionTime).getTime() + 15 * 60 * 1000
        : 0);

    if (expiryMs <= 0 || Date.now() >= expiryMs) {
      clearActiveSuperCoinHold();
      return;
    }

    superCoinHoldContextRef.current = holdData;
    setSuperCoinHoldContext(holdData);
    setSuperCoinAuthorized(true);
    setSuperCoinHoldExpiryMs(expiryMs);
    setTransactionTime(holdData.transactionTime ?? null);
    setRewardMode("superCoins");
  }, []);

  // Apply coupon function
  const applyCoupon = async () => {
    if (!cart?.items || cart.items.length === 0) return;

    setCheckoutState((prev) => ({
      ...prev,
      couponError: null,
    }));

    if (!couponCode.trim()) {
      toast({
        title: "Enter coupon",
        description: "Please enter a coupon code.",
      });
      return;
    }

    if (isEmployeeCoupon && !employeeIdInput.trim()) {
      toast({
        title: "Employee ID Required",
        description: "Please enter Employee ID for employee coupon.",
        variant: "destructive",
      });
      return;
    }

    if (isCorporateCoupon && !corporateIdInput.trim()) {
      toast({
        title: "Corporate ID Required",
        description: "Please enter Corporate ID for corporate coupon.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const orderContext = await ensureOrder();
      setCheckoutState((prev) => ({
        ...prev,
        couponCode: couponCode.trim().toUpperCase(),
      }));

      await validateAndReserveCoupon(orderContext, "apply");
    } catch (error) {
      const errorMessage = getErrorMessage(
        error,
        "Failed to validate coupon code."
      );
      toast({
        title: "Coupon Validation Failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  // Remove applied coupon
  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCheckoutState((prev) => ({
      ...prev,
      couponCode: "",
      couponApplied: false,
      couponError: null,
      reservationId: null,
      discount: 0,
      finalAmount: null,
    }));
    setCouponCode("");
    setEmployeeIdInput("");
    setCorporateIdInput("");
    toast({
      title: "Coupon Removed",
      description: "Coupon discount has been removed from your cart.",
    });
  };

  const cartItems = cart?.items ?? [];
  const cartItemCount = cartItems.length;

  const [brandDiscountMap, setBrandDiscountMap] = useState<Record<string, number>>({});
  // Per-brand SuperCoin multiplier (default 1.25, matching giftvouchers_brands'
  // DB default and the dedicated-conversion flow's surcharge). Fetched
  // alongside discount in the same request rather than a second round-trip -
  // both come from the same GET.../brands/{id} response.
  const [brandSupercoinMultiplierMap, setBrandSupercoinMultiplierMap] = useState<Record<string, number>>({});
  const fetchedBrandIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (cartItems.length === 0) return;
    const uniqueBrandIds = [...new Set(cartItems.map((i) => i.brandId))];
    const unknownBrandIds = uniqueBrandIds.filter((id) => !fetchedBrandIdsRef.current.has(id));
    if (unknownBrandIds.length === 0) return;

    unknownBrandIds.forEach((id) => fetchedBrandIdsRef.current.add(id));
    let cancelled = false;
    Promise.all(
      unknownBrandIds.map((brandId) =>
        brandApi
          .post<{ discount?: string | number; supercoinMultiplier?: string | number } | null>(`/brands/${brandId}`, {})
          .then((r) => ({
            brandId,
            discount: Number(r?.data?.discount) || 0,
            supercoinMultiplier: Number(r?.data?.supercoinMultiplier) || 1.25,
          }))
          .catch(() => ({ brandId, discount: 0, supercoinMultiplier: 1.25 }))
      )
    ).then((results) => {
      if (cancelled) return;
      setBrandDiscountMap((prev) => {
        const next = { ...prev };
        results.forEach((r) => {
          next[r.brandId] = r.discount;
        });
        return next;
      });
      setBrandSupercoinMultiplierMap((prev) => {
        const next = { ...prev };
        results.forEach((r) => {
          next[r.brandId] = r.supercoinMultiplier;
        });
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [cartItems.map((i) => i.brandId).join(",")]);

  const handleQuantityUpdate = (itemId: string, newQuantity: number) => {
    if (updatingItemId === itemId) return;
    setUpdatingItemId(itemId);
    updateQuantity(itemId, newQuantity);
    setTimeout(() => setUpdatingItemId(null), 650);
  };

  const handleRemoveClick = (itemId: string, brandName: string) => {
    setItemToDelete({ itemId, brandName });
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      removeFromCart(itemToDelete.itemId);
      toast({
        title: "Item Removed",
        description: `${itemToDelete.brandName} has been removed from your cart`,
      });
      setItemToDelete(null);
    }
  };

  const cancelDelete = () => {
    setItemToDelete(null);
  };

  // Calculate brand totals
  const brandTotals = cartItems.reduce((acc, item) => {
    const key = `${item.brandId}-${item.unitValue}`;
    const discount = item.discount ?? brandDiscountMap[item.brandId] ?? 0;
    if (acc[key]) {
      acc[key].quantity += item.quantity;
      acc[key].total += item.lineTotal;
    } else {
      acc[key] = {
        brand: item.brandName,
        brandId: item.brandId,
        quantity: item.quantity,
        price: item.unitValue,
        total: item.lineTotal,
        discount,
      };
    }
    return acc;
  }, {} as Record<string, { brand: string; brandId: string; quantity: number; price: number; total: number; discount: number }>);

  const walletBalance = walletData?.totalBalance || 0;
  const subtotal = cart?.totalAmount ?? 0;

  // SuperCoin exclusion: check if all items are from excluded brands
  const allItemsSuperCoinExcluded = cartItems.length > 0 && cartItems.every(item => isScExcluded(item.brandId, item.brandName));
  const superCoinEligibleTotal = cartItems
    .filter(item => !isScExcluded(item.brandId, item.brandName))
    .reduce((sum, item) => sum + item.lineTotal, 0);

  // Cart cashback value: for each item, its own brand cashback % × line total,
  // summed across the cart (e.g. voucher A @5% + voucher B @10% => their
  // respective cashback contributions added together). This mirrors the
  // same per-item discount/cashback field already used for cashbackPercent
  // and SuperCoin below, just expressed as an absolute value instead of a
  // weighted-average %, and computed independently of wallet/coupon
  // deductions so there's no circular dependency.
  //
  // Rounding matches GiftcardOrderService.validateAndRecomputeItems exactly:
  // each item's cashback contribution is rounded to 4 decimals (HALF_UP)
  // via exact integer arithmetic before summing, same as the backend's
  // per-line BigDecimal step — not an approximation of it.
  const cartCashbackValueScale4 = cartItems.reduce((sum, item) => {
    const pct = item.discount ?? brandDiscountMap[item.brandId] ?? 0;
    return sum + itemCashbackScale4(item.lineTotal, pct);
  }, 0);

  // Backend-driven redemption rule: 50% of the cart's cashback value,
  // hard-capped at a flat rupee amount (sabbpe.wallet.cashback-redeem-percent
  // and sabbpe.wallet.max-redeem-amount). Falls back to 50% / ₹100 only
  // until the wallet response arrives, matching the backend's own defaults.
  const cashbackRedeemPercent = walletData?.cashbackRedeemPercent ?? 50;
  const maxRedeemAmount = walletData?.maxRedeemAmount ?? 100;
  // Exact-integer final rounding to 2 decimals (HALF_UP), matching
  // GiftcardOrderService.validateWalletAmount's percentOfCashbackValue step,
  // so this number is byte-identical to what the backend will independently
  // compute and check against.
  const maxWalletUsage =
    walletCapPaise(cartCashbackValueScale4, cashbackRedeemPercent, maxRedeemAmount) / 100;

  const walletDeduction = useWalletBalance
    ? Math.min(walletBalance, maxWalletUsage)
    : 0;
  
  // Calculate coupon discount based on type
  const couponDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const couponAdjustedAmount = Math.max(
    0,
    subtotal - couponDiscount
  );

  const discountsLoaded = cartItems.every(
    (item) => item.discount !== undefined || brandDiscountMap[item.brandId] !== undefined
  );

  // Replaces the old formula (itemTotal × cashbackPercent/100 × 0.8, ₹-
  // denominated, no multiplier) with the intended rule: cap = a live-configurable
  // percent (superCoinCapPercent, default 20%) of each
  // eligible item's own face value, converted to an actual COIN count using
  // THAT item's own supercoin_multiplier (giftvouchers_brands.supercoin_multiplier,
  // default 1.25 - matches sabbpe.supercoin.redemption-surcharge-percent=25).
  // Backend enforces the identical calculation server-side in
  // FlipkartScController.initHold - see that method's comment for why (the
  // old formula had zero backend equivalent, so a tampered client request
  // could submit any coin amount at redemption time).
  //
  // maxSuperCoinRedeemable is now a COIN count (not ₹) - it's passed
  // straight into SuperCoinOTPModal's maxRedeemable prop, which the modal
  // uses as the upper bound for how many coins it actually requests in the
  // hold. effectiveMultiplier lets the ₹ deduction below correctly convert
  // a partial coin redemption back to ₹ even if a future per-brand override
  // means cart items don't all share the same multiplier.
  let totalRupeeCap = 0;
  let totalCoinCap = 0;
  if (discountsLoaded) {
    cartItems
      .filter(item => !isScExcluded(item.brandId, item.brandName))
      .forEach(item => {
        const itemTotal = item.quantity * item.unitValue;
        const multiplier = brandSupercoinMultiplierMap[item.brandId] ?? 1.25;
        const itemRupeeCap = itemTotal * ((brandCapShare(item.brandId) ?? superCoinCapPercent) / 100);
        const itemCoinCap = Math.ceil(itemRupeeCap * multiplier);
        totalRupeeCap += itemRupeeCap;
        totalCoinCap += itemCoinCap;
      });
  }
  const maxSuperCoinRedeemable = discountsLoaded ? totalCoinCap : superCoinState.balance;
  const effectiveSupercoinMultiplier = totalRupeeCap > 0 ? totalCoinCap / totalRupeeCap : 1.25;
  // Cap percent to DISPLAY: the brand's own DB share (lowest across the cart), else the global cap.
  // Same rule as the cap maths above, so the label always matches what can actually be applied.
  const displayCapPercent = (() => {
    const caps = cartItems
      .filter((item) => !isScExcluded(item.brandId, item.brandName))
      .map((item) => brandCapShare(item.brandId) ?? superCoinCapPercent);
    return caps.length > 0 ? Math.min(...caps) : superCoinCapPercent;
  })();
  // Rate caption: the brands' own DB multiplier (coins needed per Rs 1), shown as-is.
  // (effectiveSupercoinMultiplier is rounded up per item, so it is not used for display.)
  const scRateValues = discountsLoaded
    ? Array.from(
        new Set(
          cartItems
            .filter((i) => !isScExcluded(i.brandId, i.brandName))
            .map((i) => brandSupercoinMultiplierMap[i.brandId])
            .filter((m): m is number => typeof m === "number" && m > 0)
        )
      ).sort((a, b) => a - b)
    : [];
  const fmtRate = (n: number) => String(Number(n.toFixed(2)));
  const scRateText =
    scRateValues.length === 0
      ? ""
      : scRateValues.length === 1
        ? `₹1 = ${fmtRate(scRateValues[0])} SC`
        : `₹1 = ${fmtRate(scRateValues[0])}–${fmtRate(scRateValues[scRateValues.length - 1])} SC`;

  // Slider bounds: 1 coin minimum, upper bound = min(balance, cap).
  // Defaults to the max until the user drags (preserves apply-max behavior).
  const maxSCCoins = Math.max(0, Math.min(superCoinState.balance, maxSuperCoinRedeemable));
  useEffect(() => {
    if (maxSCCoins < 1) {
      setSelectedSCCoins(0);
      return;
    }
    setSelectedSCCoins((prev) => (prev < 1 ? maxSCCoins : Math.min(prev, maxSCCoins)));
  }, [maxSCCoins]);

  const superCoinDeduction = !allItemsSuperCoinExcluded && superCoinAuthorized && superCoinState.eligible
    ? Math.min(
        superCoinHoldContext?.amount ?? superCoinState.balance,
        maxSuperCoinRedeemable,
        superCoinState.balance
      ) / effectiveSupercoinMultiplier
    : 0;

  // Platform fee: percent of the voucher's face value (subtotal, the raw
  // pre-discount amount), capped at a configurable max -- matches
  // GiftcardOrderService.calculatePlatformFee on the backend exactly.
  // Percent/max come from platformFeeConfig (fetched from the DB-backed
  // endpoint above), so this stays in sync even if an admin changes them
  // with no frontend redeploy.
  // Only charged on orders that redeem SuperCoins -- pure cash orders
  // (superCoinDeduction === 0) skip the fee entirely, matching the
  // backend's same conditional check on coinsRedeemed.
  const inSuperCoinMode = rewardMode === 'superCoins';
  const FEE_PERCENT = inSuperCoinMode ? platformFeeConfig.feePercent : platformFeeConfig.feePercentCash;
  const FEE_MAX = inSuperCoinMode ? platformFeeConfig.feeMax : platformFeeConfig.feeMaxCash;
  // Cash the customer pays before the platform fee.
  const cashBeforeFee = Math.max(0, couponAdjustedAmount - walletDeduction - superCoinDeduction);
  // Method-based fee (UPI / DC / CC / NB) on that cash amount, from the DB-backed
  // payment_method_fee table. If the fee list could not be loaded, fall back to
  // the legacy percent-of-face-value fee, which the backend also applies when no
  // method is sent.
  const activePaymentMethod = paymentMethods.find((m) => m.code === selectedPaymentMethod) ?? paymentMethods[0];
  const useMethodFee = paymentMethodsLoaded && paymentMethods.length > 0;
  const PLATFORM_FEE = useMethodFee
    ? computeMethodFee(activePaymentMethod, cashBeforeFee)
    : Number(Math.min(subtotal * FEE_PERCENT, FEE_MAX).toFixed(2));

  // Final amount after coupon-adjusted amount, wallet deduction, and SuperCoin deduction
  const finalPayable = cashBeforeFee + PLATFORM_FEE;
  const uiTotalToPay = Number(finalPayable.toFixed(2));
  // SuperCoins earned: computed by the backend with the same rule it credits by
  // (per-brand earn percent, else the global rate) on the cash paid, never on the fee.
  // -- Display-only totals --
  // While the slider is being moved the coins are not applied yet (applying
  // needs the Flipkart OTP, which now happens when the user presses Pay), so
  // the on-screen total previews them. Payment itself still uses only the
  // authorised hold via buildPaymentBreakdown.
  const scPreviewDeduction =
    rewardMode === 'superCoins' &&
    !superCoinAuthorized &&
    !scPreviewOff &&
    !allItemsSuperCoinExcluded &&
    superCoinState.eligible &&
    maxSCCoins >= 1 &&
    selectedSCCoins >= 1
      ? Math.min(
          Math.min(selectedSCCoins, maxSCCoins) / effectiveSupercoinMultiplier,
          Math.max(0, couponAdjustedAmount - walletDeduction)
        )
      : 0;
  const displaySCDeduction = superCoinDeduction > 0 ? superCoinDeduction : scPreviewDeduction;
  const displayRedeem = walletDeduction + displaySCDeduction;
  const displayCash = Math.max(0, couponAdjustedAmount - displayRedeem);

  // "Pay with SuperCoins": a one-voucher cart whose brand is 100% SuperCoins
  // (database share 100) and whose coins cover the whole price. There is no
  // cash to pay, so the cash gateway is skipped and the order is settled with
  // the held coins (burn-and-order). Everything is read from the database:
  // the brand's share and its own multiplier. Carts with several vouchers
  // keep the old behaviour.
  const cartCoinPercent =
    cartItems.length === 1 ? percentFromMultiplier(brandSupercoinMultiplierMap[cartItems[0].brandId] ?? NaN) : null;
  const cartCoinsRequired = cartCoinPercent === null ? 0 : fullCoinsRequired(subtotal, cartCoinPercent);
  const cartCoinsOnly =
    inSuperCoinMode &&
    discountsLoaded &&
    cartItems.length === 1 &&
    couponDiscount <= 0 &&
    canPayFullWithCoins({
      sharePercent: brandShareMap[cartItems[0].brandId] ?? null,
      cashDue: displayCash,
      walletDeduction,
      requiredCoins: cartCoinsRequired,
      balance: superCoinState.balance,
    });
  // Coins already held (OTP done) for exactly the whole price: ready to settle.
  const cartCoinsReady =
    cartCoinsOnly && superCoinAuthorized && Math.round(superCoinHoldContext?.amount ?? 0) === cartCoinsRequired;
  const displayFee = useMethodFee
    ? computeMethodFee(activePaymentMethod, displayCash)
    : Number(Math.min(subtotal * FEE_PERCENT, FEE_MAX).toFixed(2));
  const displayTotal = Number((displayCash + displayFee).toFixed(2));
  const redeemLabel = inSuperCoinMode && !allItemsSuperCoinExcluded ? "SuperCoins to redeem" : "Cashback points to redeem";
  const earnEstimate = useSuperCoinEarnEstimate(
    cartItems.map((i) => ({ brandId: i.brandId, lineTotal: i.lineTotal })),
    displayCash,
    rewardMode === 'superCoins'
  );
  const estimatedEarn = earnEstimate ?? 0;

  // Cashback percentage from brand discounts (weighted average across cart items)
  const cashbackPercent = useMemo(() => {
    if (!cartItems.length) return 0;
    const totalLine = cartItems.reduce((s, i) => s + i.lineTotal, 0);
    if (totalLine <= 0) return 0;
    return cartItems.reduce((sum, item) => {
      const disc = item.discount ?? brandDiscountMap[item.brandId] ?? 0;
      return sum + (item.lineTotal / totalLine) * disc;
    }, 0);
  }, [cartItems, brandDiscountMap]);
  // Cashback is on the voucher cash paid, not the platform fee (matches the credit trigger).
  const cashbackAmount = displayCash * (cashbackPercent / 100);
  const earnText =
    inSuperCoinMode && !allItemsSuperCoinExcluded
      ? `Earn ${estimatedEarn.toFixed(2)} SuperCoins`
      : `Earn ${cashbackAmount.toFixed(2)} cashback points${cashbackPercent > 0 ? ` (${cashbackPercent.toFixed(0)}%)` : ""}`;

  const buildPaymentBreakdown = (
    walletEnabled: boolean,
    coupon = appliedCoupon,
    superCoinEnabled = superCoinAuthorized
  ) => {
    const currentWalletDeduction = walletEnabled
      ? Math.min(walletBalance, maxWalletUsage)
      : 0;
    const currentCouponDiscount = coupon ? coupon.discountAmount : 0;
    const currentCouponApiFinalAmount = coupon?.finalAmount ?? null;
    const currentCouponAdjustedAmount = Math.max(
      0,
      subtotal - currentCouponDiscount
    );
    const currentSuperCoinDeduction =
      !allItemsSuperCoinExcluded && superCoinEnabled && superCoinState.eligible
        ? Math.min(
            superCoinHoldContext?.amount ?? superCoinState.balance,
            maxSuperCoinRedeemable,
            superCoinState.balance
          ) / effectiveSupercoinMultiplier
        : 0;
    const currentFinalPayable = Math.max(
      0,
      currentCouponAdjustedAmount - currentWalletDeduction - currentSuperCoinDeduction
    );

    return {
      subtotal,
      walletDeduction: currentWalletDeduction,
      couponDiscount: currentCouponDiscount,
      superCoinDeduction: currentSuperCoinDeduction,
      couponApiFinalAmount: currentCouponApiFinalAmount,
      couponAdjustedAmount: currentCouponAdjustedAmount,
      finalPayable: currentFinalPayable,
    };
  };

  const persistSuperCoinHoldForPayment = (
    orderNumber: string,
    superCoinAmount: number
  ) => {
    if (!superCoinAuthorized || superCoinAmount <= 0) return;

    const holdContext = superCoinHoldContextRef.current || superCoinHoldContext;
    if (!holdContext) return;

    saveSuperCoinHoldForOrder(orderNumber, holdContext);
  };

  const cancelSuperCoinHoldIfNeeded = async (orderNumber?: string) => {
    superCoinHoldContextRef.current = null;
    setSuperCoinHoldContext(null);
    setSuperCoinHoldExpiryMs(null);
    clearActiveSuperCoinHold();
    if (orderNumber) {
      clearSuperCoinHoldForOrder(orderNumber);
    }
  };

  const unholdSuperCoin = async (orderNumber?: string) => {
    const activeHoldContext =
      superCoinHoldContextRef.current ||
      superCoinHoldContext ||
      (orderNumber ? getSuperCoinHoldForOrder(orderNumber) : null) ||
      (superCoinOrderNumber ? getSuperCoinHoldForOrder(superCoinOrderNumber) : null);
    if (!activeHoldContext || !superCoinIdentity) return;

    try {
      await cancelSuperCoinHold({
        identity: superCoinIdentity,
        merchantTransactionId: activeHoldContext.merchantTransactionId,
        merchantWalletId: activeHoldContext.merchantWalletId,
      });
      // GA4 supercoin_removed -- fires only on a genuinely confirmed
      // cancellation (the real Flipkart-side unhold call succeeded), not
      // just on the local state clear that always happens in `finally`
      // below regardless of whether the backend call actually worked.
      trackEvent("supercoin_removed", {
        coins: activeHoldContext.amount,
        transaction_id: orderNumber || superCoinOrderNumber || undefined,
      });
    } catch (error) {
      console.warn("Failed to cancel SuperCoin hold", error);
    } finally {
      superCoinHoldContextRef.current = null;
      setSuperCoinHoldContext(null);
      setSuperCoinHoldExpiryMs(null);
      clearActiveSuperCoinHold();
      clearSuperCoinHoldForOrder(orderNumber || superCoinOrderNumber || "");
    }
  };

  const requestSwitchToCashback = useCallback(() => {
    if (superCoinAuthorized) {
      setShowSuperCoinRemoveDialog(true);
      return;
    }

    setRewardMode("cashbackWallet");
  }, [superCoinAuthorized]);

  const openSuperCoinFlow = useCallback(async () => {
    if (!superCoinIdentity) {
      setPayAfterSC(false);
      return;
    }

    try {
      const orderContext = await ensureOrder();
      const orderDetails = await fetchOrderDetails(orderContext.orderNumber);
      if (String(orderDetails?.status || "").toUpperCase() !== "PENDING") {
        throw new Error("This order is no longer pending.");
      }

      // A pending order may still contain a DB reference to a previous
      // SuperCoin hold, even after Flipkart's hold TTL expired. Release/clear
      // it before opening the OTP flow so initHold can create a fresh hold.
      if (orderDetails.scMerchantTxnId) {
        await cancelSuperCoinHold({
          identity: superCoinIdentity,
          merchantTransactionId: orderDetails.scMerchantTxnId,
          merchantWalletId: superCoinMerchantWalletId,
        });
        clearSuperCoinHoldForOrder(orderContext.orderNumber);
        clearActiveSuperCoinHold();
        superCoinHoldContextRef.current = null;
        setSuperCoinHoldContext(null);
        setSuperCoinAuthorized(false);
        setSuperCoinHoldExpiryMs(null);
        setTransactionTime(null);
      }

      setSuperCoinOrderNumber(orderContext.orderNumber);
      setSuperCoinOTPModalOpen(true);
    } catch (error) {
      console.error("Failed to create order before SuperCoin hold", error);
      setPayAfterSC(false);
      const raw = error instanceof Error ? error.message : "";
      toast({
        title: "SuperCoins unavailable right now",
        description:
          !raw || /status code 4\d\d/i.test(raw)
            ? "We couldn't apply SuperCoins just now. You can pay without them or try again in a little while."
            : raw,
        variant: "destructive",
      });
    }
  }, [ensureOrder, superCoinIdentity, superCoinMerchantWalletId, toast]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!superCoinIdentity || paymentInFlightRef.current) return;
      const holdContext =
        superCoinHoldContextRef.current || superCoinHoldContext || loadActiveSuperCoinHold();
      if (!holdContext) return;
      const payload = JSON.stringify({
        identity: superCoinIdentity,
        merchantTransactionId: holdContext.merchantTransactionId,
        merchantWalletId: holdContext.merchantWalletId,
      });
      let token: string | undefined;
      try {
        token = JSON.parse(localStorage.getItem("authUser") || "{}").token;
      } catch {}
      void fetch(`${import.meta.env.VITE_API_BASE_URL || ""}/v1/supercoin/unhold`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: payload,
        keepalive: true,
      });
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [superCoinIdentity]);

  // ONE Pay button + the method selector. The selected mode decides the
  // gateway: UPI -> Juspay UPI intent; NB / Debit / Credit -> Easebuzz.
  const payViaRef = useRef<"easebuzz" | "choose">("easebuzz");

  // Step 1: Create Order in Database
  // Settle a fully-covered cart with the held SuperCoins (no cash payment).
  const payCartWithCoins = async () => {
    if (tamperedOrderNumber !== null) return;
    try {
      setPaymentSheetOpen(true);
      const orderContext = await ensureOrder();
      await recordC3ForOrder(orderContext.orderNumber);
      const result = await burnSuperCoinOrder({
        orderNumber: orderContext.orderNumber,
        displayName: cartItems[0]?.brandName || "Gift360 Voucher",
        amount: subtotal,
        clientId: user!.clientId,
      });
      if (result?.success === false) {
        if (isOrderTamperingSignal(result)) {
          await unholdSuperCoin(orderContext.orderNumber);
          lockTamperedCheckout(orderContext.orderNumber);
          return;
        }
        const code = result.errorCode || result.error;
        await unholdSuperCoin(orderContext.orderNumber);
        setPaymentSheetOpen(false);
        toast({
          title:
            code === "VOUCHER_CONVERSION_FAILED" ? "Voucher could not be issued" : "SuperCoin payment failed",
          description:
            code === "VOUCHER_CONVERSION_FAILED"
              ? "Your coins have been refunded."
              : result.message || "Please try again.",
          variant: "destructive",
        });
        return;
      }
      // The backend consumed only this order's purchased cart rows.
      paymentInFlightRef.current = true;
      await cancelSuperCoinHoldIfNeeded(orderContext.orderNumber);
      void refreshCart();
      try { sessionStorage.setItem("justReturnedFromPayment", "true"); } catch {}
      setLocation("/orders");
    } catch (error) {
      await unholdSuperCoin();
      setPaymentSheetOpen(false);
      if (isOrderTamperingSignal(error)) {
        lockTamperedCheckout();
        return;
      }
      toast({
        title: "SuperCoin payment failed",
        description: getErrorMessage(error, "Please try again."),
        variant: "destructive",
      });
    }
  };

  const handlePayNow = async (gateway: "ntt" | "easebuzz" | "choose", preference?: PaymentPreference) => {
    if (tamperedOrderNumber !== null) return;
    if (!isAuthenticated) {
      toast({
        title: "Login required",
        description: "Please login to place an order",
        variant: "destructive",
      });
      setLocation("/login");
      return;
    }

    if (!user?.clientId) {
      toast({
        title: "Error",
        description: "User client ID not found. Please login again.",
        variant: "destructive",
      });
      return;
    }

    if (cartCoinsReady) {
      await payCartWithCoins();
      return;
    }

    try {
      setPaymentSheetOpen(true);
      const paymentBreakdown = buildPaymentBreakdown(useWalletBalance);
      const orderContext = await ensureOrder();
      await recordC3ForOrder(orderContext.orderNumber);
      if (preference && (orderContext.orderNumber !== superCoinOrderNumber ||
          !superCoinHoldContextRef.current || paymentBreakdown.superCoinDeduction <= 0)) {
        throw new Error("SuperCoin redemption changed. Please review your order again.");
      }

      const validateResult = await validateAndReserveCoupon(orderContext, "pay");
      console.log("[pay] validate status/message", {
        status: validateResult.httpStatus ?? 200,
        message: validateResult.message || validateResult.httpMessage || "OK",
      });

      await persistSuperCoinHoldForPayment(
        orderContext.orderNumber,
        paymentBreakdown.superCoinDeduction
      );

      validateOrder(orderContext.orderNumber, gateway, paymentBreakdown, preference);
    } catch (error) {
      await cancelSuperCoinHoldIfNeeded();
      if (isOrderTamperingSignal(error)) {
        lockTamperedCheckout();
        return;
      }
      const errorMessage = getErrorMessage(
        error,
        "Failed to continue checkout. Please try again."
      );
      console.error("[pay] checkout stopped", {
        message: errorMessage,
      });
      toast({
        title: "Checkout Failed",
        description: errorMessage,
        variant: "destructive",
      });
      setPaymentSheetOpen(false);
    }
  };

  const mixedPayment = displaySCDeduction > 0 && displayCash > 0 && !cartCoinsOnly;
  const buyLabel = mixedPayment ? "Pay via SC + Cash" : cartCoinsReady ? "Pay with SuperCoins" : "Buy Now";
  const onBuyNow = () => requireC3(() => {
    if (tamperedOrderNumber !== null) return;
    if (!isAuthenticated) {
      void handlePayNow("easebuzz");
      return;
    }
    if (cartCoinsReady) {
      // Coins already cover everything: nothing to choose, go straight to settling.
      void handlePayNow("choose");
      return;
    }
    if (mixedPayment) {
      onPayUsingPressed();
      return;
    }
    setPayOpen(true);
  });

  const onPayUsingPressed = () => requireC3(() => {
    if (tamperedOrderNumber !== null) return;
    setPreferredPayment(undefined);
    payViaRef.current = "choose";
    if (rewardMode === 'superCoins' && !superCoinAuthorized && scPreviewDeduction > 0) {
      setPayOpen(false);
      if (mixedPayment) setChoosingPreference(true);
      else setScPromptOpen(true);
      return;
    }
    setPayOpen(false);
    void handlePayNow("choose");
  });

  // After the Flipkart OTP succeeds, show the redeemed countdown; it calls
  // handlePayNow when the 3-2-1 timer hits zero.
  useEffect(() => {
    if (payAfterSC && superCoinAuthorized && superCoinHoldContext) {
      setPayAfterSC(false);
      setScRedeemedOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payAfterSC, superCoinAuthorized, superCoinHoldContext]);

  // Keep the floating bubbles clear of the sticky Buy Now bar.
  useEffect(() => {
    document.body.dataset.cartBar = "1";
    return () => {
      delete document.body.dataset.cartBar;
    };
  }, []);

  const validateOrder = (
    orderNumber: string,
    gateway: "ntt" | "easebuzz" | "choose",
    paymentBreakdown: ReturnType<typeof buildPaymentBreakdown>,
    preference?: PaymentPreference
    ) => {
    console.log("ðŸ” Validating order:", orderNumber);
    console.log("Payment breakdown", paymentBreakdown);

      validateOrderMutation.mutate(
        {
          orderNumber: orderNumber,
          cartTotal: paymentBreakdown.subtotal,
          walletAmount: paymentBreakdown.walletDeduction,
          walletUsed: useWalletBalance,
        },
      {
        onSuccess: (validationResponse) => {
          console.log("âœ… Validation response:", validationResponse);

          if (isOrderTamperingSignal(validationResponse)) {
            void cancelSuperCoinHoldIfNeeded(orderNumber);
            lockTamperedCheckout(orderNumber);
            return;
          }

          if (!validationResponse.valid || (preference && !superCoinHoldContextRef.current)) {
            void cancelSuperCoinHoldIfNeeded(orderNumber);
            setPaymentSheetOpen(false);
            toast({
              title: "Validation Failed",
              description: validationResponse.message,
              variant: "destructive",
            });
            return;
          }

          console.log(
            "ðŸ’³ Payment required. Amount:",
            validationResponse.amountToPay
          );
          // Proceed to payment without storing snapshot
          // Post-payment pages fetch fresh data from backend
          if (gateway === "choose") {
            setPaymentSheetOpen(false);
            setPayUsingOrder({ orderNumber, preference });
            return;
          }
          startBackendPayment(orderNumber);
        },
        onError: (error) => {
          void cancelSuperCoinHoldIfNeeded(orderNumber);
          setPaymentSheetOpen(false);
          if (isOrderTamperingSignal(error)) {
            lockTamperedCheckout(orderNumber);
            return;
          }
          console.error("âŒ Validation error:", error);
          toast({
            title: "Validation Failed",
            description:
              error.message || "Failed to validate order. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const startBackendPayment = (orderNumber: string, methodCode?: string, inline?: (url: URL | null, hostedUrl?: string) => void) => {
    backendPaymentMutation.mutate(
      {
        orderNumber,
        paymentMethod: useMethodFee ? methodCode ?? activePaymentMethod?.code : undefined,
        // UPI is handled by Juspay; never offer it on the Easebuzz checkout.
        paymentModes: useMethodFee ? easebuzzPaymentModes(paymentMethods) : undefined,
      },
      {
      onSuccess: (response) => {
        if (isOrderTamperingSignal(response)) {
          inline?.(null);
          void cancelSuperCoinHoldIfNeeded(orderNumber);
          lockTamperedCheckout(orderNumber);
          return;
        }
        const isSuccess = response.status === 1 || response.status === true;
        const paymentUrl =
          response.payment_url || response.paymentUrl || response.data;

        if (!isSuccess || !paymentUrl) {
          inline?.(null);
          void cancelSuperCoinHoldIfNeeded(orderNumber);
          setPaymentSheetOpen(false);
          console.error("No payment URL in response:", response);
          toast({
            title: "Payment initiation failed",
            description:
              response.message ||
              "Unable to initiate payment. Please try again.",
            variant: "destructive",
          });
          return;
        }

        paymentInFlightRef.current = true;
        clearActiveSuperCoinHold();
        // GA4 payment_initiated -- backend-driven SabbPe path (the current
        // production flow, server-computed amount). Mirrors the same event
        // on the Atom and Easebuzz paths above for consistency.
        trackEvent("payment_initiated", {
          value: uiTotalToPay,
          currency: "INR",
          transaction_id: orderNumber,
          gateway: "sabbpe",
        });
        if (inline) {
          inline(inlineCardCheckoutUrl(paymentUrl), paymentUrl);
          return;
        }
        window.location.href = paymentUrl;
      },
      onError: (error) => {
        inline?.(null);
        void cancelSuperCoinHoldIfNeeded(orderNumber);
        setPaymentSheetOpen(false);
        if (isOrderTamperingSignal(error)) {
          lockTamperedCheckout(orderNumber);
          return;
        }
        console.error("Payment initiation error:", error);
        toast({
          title: "Payment failed",
          description: "Failed to initiate payment. Please try again.",
          variant: "destructive",
        });
      },
      }
    );
  };

  // Step 2: Initiate Payment
  const initiatePayment = async (
    amount: number,
    orderNumber: string,
    token: string
  ) => {
    console.log("Initiating payment with token:", token);

    // Check if script is loaded
    if (scriptStatus !== "ready") {
      void cancelSuperCoinHoldIfNeeded(orderNumber);
      setPaymentSheetOpen(false);
      toast({
        title: "Payment system loading",
        description: "Please wait a moment and try again.",
        variant: "destructive",
      });
      return;
    }

    // Check if AtomPaynetz is available
    if (typeof window.AtomPaynetz !== "function") {
      void cancelSuperCoinHoldIfNeeded(orderNumber);
      setPaymentSheetOpen(false);
      console.error("AtomPaynetz not available:", window.AtomPaynetz);
      toast({
        title: "Payment system error",
        description:
          "Payment gateway not initialized. Please refresh the page.",
        variant: "destructive",
      });
      return;
    }

    if (!user?.clientId) {
      void cancelSuperCoinHoldIfNeeded(orderNumber);
      setPaymentSheetOpen(false);
      toast({
        title: "Error",
        description: "User information missing. Please login again.",
        variant: "destructive",
      });
      return;
    }

    const dataToEncrypt = `${orderNumber}|${user.clientId}`;

    const encryptedData = await encrypt(dataToEncrypt);

    // Call the payment process API
    paymentMutation.mutate(
      { amount, orderNumber: orderNumber, encryptedData: encryptedData, token },
      {
        onSuccess: (data) => {
          console.log("Payment process response:", data);

          if (data.responseDetails?.txnStatusCode !== "OTS0000") {
            void cancelSuperCoinHoldIfNeeded(orderNumber);
            setPaymentSheetOpen(false);
            toast({
              title: "Payment initiation failed",
              description:
                data.responseDetails?.txnDescription || "Please try again",
              variant: "destructive",
            });
            return;
          }

          const options = {
            atomTokenId: data.atomTokenId,
            merchId: import.meta.env.VITE_PAYMENT_TRANSACTION_MERCHANTID,
            custEmail: "contact@gift360.io",
            custMobile: "9876543210",
            returnUrl: import.meta.env.VITE_PAYMENT_RETURN_BACKEND_URL,
  };

          console.log("Opening payment gateway:", options);

          try {
            paymentInFlightRef.current = true;
            // GA4 payment_initiated -- fires only once every guard clause
            // above has passed and the customer is genuinely being handed
            // off to the gateway. This is the exact gap tonight's manual
            // investigations kept reconstructing by hand (order shows PAID
            // at the gateway but the app never reflected it) -- now visible
            // directly against the eventual purchase event in GA4.
            trackEvent("payment_initiated", {
              value: amount,
              currency: "INR",
              transaction_id: orderNumber,
              gateway: "atom",
            });
            new window.AtomPaynetz(options, import.meta.env.VITE_PAYMENT_ENV);
          } catch (error) {
            void cancelSuperCoinHoldIfNeeded(orderNumber);
            setPaymentSheetOpen(false);
            console.error("Payment gateway error:", error);
            toast({
              title: "Payment error",
              description: "Failed to open payment gateway. Please try again.",
              variant: "destructive",
            });
          }
        },
        onError: (error) => {
          void cancelSuperCoinHoldIfNeeded(orderNumber);
          setPaymentSheetOpen(false);
          console.error("Payment process error:", error);
          toast({
            title: "Payment failed",
            description: "Failed to initiate payment. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const initiateEasebuzzPayment = async (
    amount: number,
    orderNumber: string,
    token: string,
    paymentBreakdown: ReturnType<typeof buildPaymentBreakdown>
  ) => {
    console.log("ðŸ’³ Initiating Easebuzz payment");

    if (easebuzzScriptStatus !== "ready") {
      void cancelSuperCoinHoldIfNeeded(orderNumber);
      setPaymentSheetOpen(false);
      toast({
        title: "Payment system loading",
        description: "Please wait a moment and try again.",
        variant: "destructive",
      });
      return;
    }

    // Use SabbPe initiate format.
    // Send encrypted_order_ref so callback txnid maps to the actual order number.
    if (!user?.clientId) {
      void cancelSuperCoinHoldIfNeeded(orderNumber);
      setPaymentSheetOpen(false);
      toast({
        title: "Error",
        description: "User information missing. Please login again.",
        variant: "destructive",
      });
      return;
    }
    const encryptedOrderRef = await encrypt(`${orderNumber}|${user.clientId}`);
    const sabbpeFrontendUrl = import.meta.env.VITE_SABBPE_FRONTEND_URL || window.location.hostname;

    const paymentRequest = {
      sabbpe_token: token,
      amount,
      productinfo: import.meta.env.VITE_SABBPE_PRODUCT_INFO || "Gift Voucher Purchase",
      frontend_url: sabbpeFrontendUrl,
      encrypted_order_ref: encryptedOrderRef,
      client_id: user.clientId, // âœ… Explicitly pass client_id for udf2
      customer: {
        firstname: import.meta.env.VITE_PAYMENT_CUSTFIRSTNAME || user?.name || "Test",
        email: import.meta.env.VITE_PAYMENT_CUSTEMAIL || user?.email || "contact@sabbpe.com",
        phone: import.meta.env.VITE_PAYMENT_CUSTMOBILE || user?.mobile || "9876543210",
      },
    };

    console.log("Payment breakdown", paymentBreakdown);
    console.log("Gateway amount passed:", amount);
    console.log("UI total to pay used in request:", uiTotalToPay);
    console.log("ðŸ“¤ Easebuzz payment request:", paymentRequest);

    easebuzzPaymentMutation.mutate(paymentRequest, {
      onSuccess: (response) => {
        console.log("âœ… Easebuzz response:", response);

        const isSuccess =
          response.status === 1 || response.status === true;

        if (!isSuccess) {
          void cancelSuperCoinHoldIfNeeded(orderNumber);
          setPaymentSheetOpen(false);
          toast({
            title: "Payment initiation failed",
            description:
              response.message ||
              "Unable to initiate payment. Please try again.",
            variant: "destructive",
          });
          return;
        }

        // Sabbpe returns payment_url (with underscore)
        const paymentUrl = response.payment_url || (response as { paymentUrl?: string }).paymentUrl || response.data;

        if (!paymentUrl) {
          void cancelSuperCoinHoldIfNeeded(orderNumber);
          setPaymentSheetOpen(false);
          console.error("âŒ No payment URL in response:", response);
          toast({
            title: "Payment error",
            description: "Invalid payment response. Please try again.",
            variant: "destructive",
          });
          return;
        }

        console.log("ðŸ”‘ Redirecting to payment URL:", paymentUrl);

        paymentInFlightRef.current = true;
        clearActiveSuperCoinHold();
        // GA4 payment_initiated -- Easebuzz path, mirrors the other two.
        trackEvent("payment_initiated", {
          value: amount,
          currency: "INR",
          transaction_id: orderNumber,
          gateway: "easebuzz",
        });
        window.location.href = paymentUrl;
      },
      onError: (error) => {
        void cancelSuperCoinHoldIfNeeded(orderNumber);
        setPaymentSheetOpen(false);
        console.error("âŒ Easebuzz error:", error);
        toast({
          title: "Payment failed",
          description: "Failed to initiate Easebuzz payment. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  const isProcessing =
    createOrderMutation.isPending ||
    validateCouponMutation.isPending ||
    validateOrderMutation.isPending ||
    backendPaymentMutation.isPending ||
    paymentMutation.isPending ||
    easebuzzPaymentMutation.isPending;

  useEffect(() => {
    const search = location.includes("?") ? location.split("?")[1] : "";
    const autoPay = new URLSearchParams(search).get("autopay");

    if (autoPay !== "easebuzz") return;
    if (autoPayTriggeredRef.current) return;
    if (cartLoading || isProcessing) return;
    if (easebuzzScriptStatus !== "ready") return;
    if (!cart || cart.items.length === 0) return;

    autoPayTriggeredRef.current = true;
    handlePayNow("easebuzz");
    setLocation("/cart");
  }, [
    location,
    cart,
    cartLoading,
    isProcessing,
    easebuzzScriptStatus,
    setLocation,
  ]);

  useEffect(() => {
    const search = location.includes("?") ? location.split("?")[1] : "";
    const tab = new URLSearchParams(search).get("tab");
    if (tab === "cart" || tab === "voucher") {
      setActiveTab(tab);
    }
  }, [location]);

  // Deep link from PaymentDetailsSheet: /cart?tab=cart&payopen=1 opens the
  // pay-mode sheet once the cart has items (reward mode comes from the
  // gift360.cartRewardMode sessionStorage flag set by the caller).
  const payOpenTriggeredRef = useRef(false);
  useEffect(() => {
    const search = location.includes("?") ? location.split("?")[1] : "";
    if (new URLSearchParams(search).get("payopen") !== "1") return;
    if (payOpenTriggeredRef.current) return;
    if (cartLoading) return;
    if (!cart || cart.items.length === 0) return;
    payOpenTriggeredRef.current = true;
    setPayOpen(true);
    setLocation("/cart?tab=cart");
  }, [location, cart, cartLoading, setLocation]);

  const handleTabChange = (tab: "cart" | "voucher") => {
    setActiveTab(tab);
    setLocation(`/cart?tab=${tab}`);
  };

  const handleProceedFromItem = (item: { brandId: string; quantity: number; unitValue: number }) => {
    setSheetBrandId(item.brandId);
    setSheetAmount(item.unitValue);
    setSheetQuantity(item.quantity);
    setSheetOpen(true);
    // GA4 begin_checkout -- the moment a specific item moves from cart
    // browsing into the actual payment flow (amount/quantity now fixed).
    trackEvent("begin_checkout", {
      items: [
        {
          item_id: item.brandId,
          quantity: item.quantity,
          price: item.unitValue,
        },
      ],
      value: item.quantity * item.unitValue,
      currency: "INR",
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="relative flex-1 flex items-center justify-center pb-20 md:pb-0 overflow-hidden">
          <div className="absolute inset-0 bg-hero-aurora">
            <div className="absolute inset-0 hero-grain opacity-50 pointer-events-none" />
          </div>
          <div className="relative z-10 text-center space-y-5 p-6 max-w-md w-full">
            <div className="relative inline-block">
              <span className="absolute -inset-[3px] rounded-3xl bg-gold-gradient blur-[2px] opacity-80" />
              <div className="relative w-20 h-20 rounded-3xl bg-blackcard card-edge flex items-center justify-center g-float mx-auto">
                <ShoppingBag className="h-9 w-9 text-amber-300" />
                      </div>
                    </div>
            <div>
              <h1 className="text-3xl font-extrabold mb-1">
                <span className="text-gold-gradient">Please Login</span>
              </h1>
              <p className="text-sm text-white/70 font-medium">
                You need to be logged in to view your cart
              </p>
            </div>
            {guestCartCount > 0 && (
              <div className="rounded-2xl bg-blackcard card-edge p-4 text-left">
                <p className="text-sm text-white/80 mb-1">
                  You have <strong className="text-amber-200">{guestCartCount} item(s)</strong> in your cart
                </p>
                <p className="text-xs text-white/60">
                  Login to sync your cart and proceed to checkout
                </p>
              </div>
            )}
            <Link href="/login">
              <button className="h-12 px-8 rounded-2xl bg-gold-gradient text-amber-950 font-bold shadow-lg shadow-amber-500/30 hover:brightness-110 active:scale-95 transition-all mt-2">
                Login to Continue
              </button>
            </Link>
          </div>
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    );
  }

  if (cartLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="relative flex-1 flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 bg-hero-aurora">
            <div className="absolute inset-0 hero-grain opacity-50 pointer-events-none" />
          </div>
          <div className="relative z-10 animate-spin rounded-full h-12 w-12 border-b-2 border-amber-300" />
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    );
  }

  if (cartError) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="relative flex-1 flex items-center justify-center px-4 overflow-hidden">
          <div className="absolute inset-0 bg-hero-aurora">
            <div className="absolute inset-0 hero-grain opacity-50 pointer-events-none" />
          </div>
          <div className="relative z-10 text-center space-y-4">
            <h1 className="text-2xl font-extrabold"><span className="text-gold-gradient">Error Loading Cart</span></h1>
            <p className="text-white/70">Please try again</p>
            <Link href="/brands">
              <button className="h-11 px-6 rounded-2xl bg-gold-gradient text-amber-950 font-bold shadow-lg shadow-amber-500/30 hover:brightness-110 active:scale-95 transition-all">Back to Shopping</button>
            </Link>
          </div>
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    );
  }

  // Show the hard empty-cart state only for the cart tab.
  if (activeTab === "cart" && (!cart || !cart.items || cart.items.length === 0)) {
    return (
    <div className="cart-color-system cart-page min-h-screen flex flex-col">
        <Header />
        <main className="relative flex-1 flex items-center justify-center pb-20 md:pb-0 px-4">
          <div className="empty-cart text-center">
            <h3 className="empty-text">Your cart is empty</h3>
            <p>Add vouchers to get started</p>
            <Link href="/brands">
              <button className="h-11 px-6 rounded-2xl cart-gradient-fill font-bold shadow-lg shadow-[rgba(151,71,255,0.25)] hover:brightness-110 active:scale-95 transition-all mt-4">
                Start Shopping
              </button>
            </Link>
          </div>
        </main>
        <Footer />
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <div className="cart-color-system cart-page min-h-screen flex flex-col">
      <Header />

      <main className="relative flex-1 overflow-hidden">
        {/* Home backdrop */}
        <div className="fixed inset-0 z-0" style={{ backgroundColor: "#f3f5f9" }} />

        <div className="relative z-10 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2 sm:pt-8 sm:pb-6">
            <h1 className="cart-title text-2xl sm:text-4xl font-extrabold mb-1 cart-text-primary">
              Shopping Cart
            </h1>
            <p className="text-sm sm:text-base font-medium cart-text-secondary">
              {cartItemCount} {cartItemCount === 1 ? "item" : "items"} in your cart
            </p>
          </div>
        </div>

        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-32 lg:pb-10">

          {activeTab === "cart" ? (
          <div className="grid lg:grid-cols-3 gap-6 sm:gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3 sm:space-y-4">
              {cartItems.map((item) => (
                <div key={item.itemId} className="cart-surface rounded-3xl p-4 sm:p-6 shadow-[0_12px_32px_rgba(108,92,231,0.12)]">
                  <div className="flex gap-4 sm:gap-6">
                    <CartItemImage src={item.image} alt={item.brandName} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 sm:gap-4 mb-2 sm:mb-3">
                        <div>
                          <h3 className="font-bold text-base sm:text-lg mb-0.5 sm:mb-1 cart-text-primary">
                            {item.brandName}
                          </h3>
                          <p className="text-xs sm:text-sm cart-text-secondary">
                            ₹{item.unitValue.toFixed(2)} each
                          </p>
                        </div>

                        <button
                          className="h-9 w-9 rounded-xl flex items-center justify-center cart-text-secondary hover:text-red-500 hover:bg-red-500/10 transition-colors"
                          onClick={() => handleRemoveClick(item.itemId, item.brandName)}
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <button
                            className="h-8 w-8 rounded-lg border border-[var(--cart-secondary)] bg-[rgba(162,155,254,0.12)] cart-text-primary flex items-center justify-center hover:bg-[rgba(162,155,254,0.2)] disabled:opacity-40 transition-all"
                            onClick={() => handleQuantityUpdate(item.itemId, item.quantity - 1)}
                            disabled={item.quantity <= 1 || updatingItemId === item.itemId}
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </button>

                          <span className="w-7 text-center font-bold text-sm sm:text-base cart-text-primary">
                            {item.quantity}
                          </span>

                          <button
                            className="h-8 w-8 rounded-lg border border-[var(--cart-secondary)] bg-[rgba(162,155,254,0.12)] cart-text-primary flex items-center justify-center hover:bg-[rgba(162,155,254,0.2)] disabled:opacity-40 transition-all"
                            onClick={() => handleQuantityUpdate(item.itemId, Math.min(MAX_QUANTITY_PER_ITEM, item.quantity + 1))}
                            disabled={updatingItemId === item.itemId || item.quantity >= MAX_QUANTITY_PER_ITEM}
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <p className="text-lg sm:text-xl font-extrabold text-[var(--cart-primary)]">
                          ₹{item.lineTotal.toFixed(2)}
                        </p>

                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <Link href="/">
                <span className="mt-1 inline-flex cursor-pointer items-center gap-1.5 px-1 py-2 text-sm font-semibold text-[var(--cart-primary)]">
                  <Plus className="h-4 w-4" /> Add more vouchers
                </span>
              </Link>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <Card className="cart-surface lg:sticky lg:top-20 rounded-3xl border-0 shadow-[0_20px_45px_rgba(108,92,231,0.12)]">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <h2 className="text-lg font-extrabold cart-text-primary">Order Summary</h2>

                  {/*
                  {pendingQuizReward?.status === "PENDING" && (
                    <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-900">
                      <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="h-4 w-4 shrink-0" />
                      <span className="flex-1">+5 bonus SuperCoins on purchase</span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5" />
                        {quizRewardSecondsLeft > 0
                          ? `${Math.floor(quizRewardSecondsLeft / 60)}:${String(quizRewardSecondsLeft % 60).padStart(2, "0")}`
                          : "Expired"}
                      </span>
                    </div>
                  )}
                  */}

                  {/* Mode toggle */}
                  <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1" role="tablist" aria-label="Reward type">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rewardMode === 'cashbackWallet' || allItemsSuperCoinExcluded}
                      onClick={() => requestSwitchToCashback()}
                      className={`flex h-9 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-center transition-colors ${
                        rewardMode === 'cashbackWallet' || allItemsSuperCoinExcluded
                          ? 'bg-[#34D399] text-white shadow-sm'
                          : 'text-muted-foreground'
                      } ${allItemsSuperCoinExcluded ? 'col-span-2' : ''}`}
                    >
                      <span className="text-[10px] font-medium leading-none">
                        Pay via
                      </span>
                      <span className="flex items-center gap-1 text-[11px] font-bold leading-none">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        cash/wallet
                      </span>
                    </button>
                    {!allItemsSuperCoinExcluded && (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={rewardMode === 'superCoins'}
                        onClick={() => { setScPreviewOff(false); setUseWalletBalance(false); setRewardMode('superCoins'); }}
                        className={`flex h-9 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-center transition-colors ${
                          rewardMode === 'superCoins' ? 'bg-[#34D399] text-white shadow-sm' : 'text-muted-foreground'
                        }`}
                      >
                        <span className="text-[10px] font-medium leading-none">
                          Pay via
                        </span>
                        <span className="flex items-center gap-1 text-[11px] font-bold leading-none">
                          Cash+
                          <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="h-3.5 w-3.5 shrink-0" />
                          SuperCoins
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Rate, same slot in both modes */}
                  <p className="-mt-1 text-center text-xs font-medium text-muted-foreground">
                    {(rewardMode === 'cashbackWallet' || allItemsSuperCoinExcluded)
                      ? "Earn cashback points · 1 point = ₹1"
                      : `${scRateText ? `${scRateText} · ` : ""}up to ${displayCapPercent}% of voucher value`}
                  </p>

                  {/* One redeem control per mode, same footprint */}
                  {(rewardMode === 'cashbackWallet' || allItemsSuperCoinExcluded) ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={useWalletBalance}
                      disabled={walletBalance <= 0}
                      onClick={() => setUseWalletBalance(!useWalletBalance)}
                      className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[rgba(151,71,255,0.25)] bg-[rgba(151,71,255,0.05)] px-3 py-3 text-left disabled:opacity-60"
                    >
                      <Wallet className="h-5 w-5 shrink-0 text-[var(--cart-primary)]" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold cart-text-primary">Use cashback points</span>
                        <span className="block text-xs text-muted-foreground">
                          {walletBalance > 0
                            ? `${walletBalance.toFixed(2)} points available · use up to ${maxWalletUsage.toFixed(2)} here`
                            : "No cashback points yet"}
                        </span>
                      </span>
                      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${useWalletBalance ? 'bg-[var(--cart-primary)]' : 'bg-gray-300'}`}>
                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${useWalletBalance ? 'left-[22px]' : 'left-0.5'}`} />
                      </span>
                      <span className="flex w-full items-center gap-1.5 border-t border-[rgba(151,71,255,0.15)] pt-1.5 text-xs">
                        <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="h-4 w-4 shrink-0 object-contain anim-sc-wiggle" />
                        <span className="text-muted-foreground">SuperCoins balance:</span>
                        <span className="font-bold tabular-nums text-[var(--cart-primary)]">
                          {scBalance.isLoading
                            ? "…"
                            : scBalance.data == null
                            ? "—"
                            : scBalance.data === "NA"
                            ? "NA"
                            : scBalance.data.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </span>
                      </span>
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-2xl border border-[rgba(151,71,255,0.25)] bg-[rgba(151,71,255,0.05)] px-3 py-3">
                      <div className={superCoinState.eligible ? "hidden" : ""}>
                        <SuperCoinStatusCard
                          mobile={user?.mobile}
                          enabled={superCoinAuthorized}
                          maxRedeemable={maxSuperCoinRedeemable}
                          estimatedEarn={estimatedEarn}
                          hideToggle
                          coinsOnHold={0}
                          supercoinMultiplier={effectiveSupercoinMultiplier}
                          onStateChange={({ eligible, balance, enabled }) =>
                            setSuperCoinState({ eligible, balance, enabled })
                          }
                        />
                      </div>

                      {superCoinState.eligible && superCoinAuthorized && (
                        <div className="flex items-center gap-3">
                          <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="h-5 w-5 shrink-0" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-[#7C3AED]">
                              {Math.round(superCoinHoldContext?.amount ?? 0)} coins applied · saving ₹{superCoinDeduction.toFixed(2)}
                            </span>
                            {transactionTime && !countdown.expired && (
                              <span className="flex items-center gap-1 text-xs text-[#7C3AED]">
                                <Clock className="h-3 w-3" /> Pay within {countdown.display}
                              </span>
                            )}
                          </span>
                          <button
                            type="button"
                            className="text-xs font-semibold text-[#7C3AED] underline"
                            onClick={async () => {
                              await unholdSuperCoin(superCoinOrderNumber || undefined);
                              setScPreviewOff(false);
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      )}

                      {superCoinState.eligible && !superCoinAuthorized && maxSCCoins >= 1 && (
                        <>
                          <div className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-[#7C3AED]">
                              <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="h-4 w-4" />
                              Use SuperCoins
                            </span>
                            <span className="text-sm font-bold tabular-nums text-[#7C3AED]">
                              {scPreviewOff ? 0 : selectedSCCoins} coins
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={maxSCCoins}
                            step={1}
                            value={scPreviewOff ? 0 : Math.min(Math.max(selectedSCCoins, 1), maxSCCoins)}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (v < 1) { setScPreviewOff(true); return; }
                              setScPreviewOff(false);
                              setSelectedSCCoins(v);
                            }}
                            aria-label="SuperCoins to use"
                            className="sc-coin-slider h-2 w-full cursor-pointer appearance-none rounded-full outline-none"
                            style={{
                              background: `linear-gradient(to right, #9747FF 0%, #9747FF ${
                                scPreviewOff ? 0 : (Math.min(Math.max(selectedSCCoins, 1), maxSCCoins) / maxSCCoins) * 100
                              }%, rgba(151,71,255,0.2) ${
                                scPreviewOff ? 0 : (Math.min(Math.max(selectedSCCoins, 1), maxSCCoins) / maxSCCoins) * 100
                              }%, rgba(151,71,255,0.2) 100%)`,
                            }}
                          />
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Balance {superCoinState.balance.toFixed(0)} · max {maxSCCoins}</span>
                          </div>
                        </>
                      )}

                      {superCoinState.eligible && !superCoinAuthorized && maxSCCoins < 1 && (
                        <p className="text-sm text-muted-foreground">
                          {superCoinState.balance <= 0
                            ? "No SuperCoins to use right now. You'll still earn coins on this order."
                            : "SuperCoins can't be used on this cart."}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Same breakdown in both modes */}
                  <div className="space-y-1.5 border-t border-black/5 pt-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="cart-text-secondary">Subtotal</span>
                      <span className="font-medium cart-text-primary">₹{subtotal.toFixed(2)}</span>
                    </div>
                    {appliedCoupon && couponDiscount > 0 && (
                      <div className="flex items-center justify-between text-[var(--cart-primary)]">
                        <span>Coupon ({appliedCoupon.code})</span>
                        <span className="font-medium">-₹{couponDiscount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className={`flex items-center justify-between ${displayRedeem > 0 ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                      <span>{redeemLabel}</span>
                      <span className="font-medium tabular-nums">-₹{displayRedeem.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="cart-text-secondary">
                        Platform fee{useMethodFee && activePaymentMethod && displayCash > 0 ? ` · ${activePaymentMethod.label}` : ""}
                      </span>
                      <span className="font-medium cart-text-primary tabular-nums">₹{displayFee.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="border-t border-black/5 pt-3">
                    <div className="flex items-end justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide cart-text-secondary">Total to pay</p>
                      <span className="text-3xl font-extrabold leading-none tabular-nums text-[var(--cart-primary)]">
                        ₹{displayTotal.toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-2 flex items-center justify-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      {rewardMode === 'superCoins' && !allItemsSuperCoinExcluded && (
                        <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="h-3.5 w-3.5" />
                      )}
                      {earnText}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="cart-gradient-fill hidden h-12 w-full items-center justify-center rounded-2xl font-bold shadow-lg shadow-[rgba(108,92,231,0.25)] transition-all active:scale-[0.98] disabled:opacity-50 lg:flex"
                    onClick={onBuyNow}
                    disabled={isProcessing || cartItems.length === 0 || tamperedOrderNumber !== null}
                  >
                    {buyLabel}
                  </button>
                </CardContent>
              </Card>
            </div>
          </div>
          ) : (
          <div className="mt-6 space-y-4">
            <style>{`
              .voucher-tab-card-copy p {
                margin-top: 8px;
                font-family: Poppins, sans-serif;
                font-weight: 600;
                font-size: 16px;
                line-height: 100%;
                letter-spacing: 0%;
              }
            `}</style>
            {ordersLoading ? (
              <div className="mx-auto flex h-[120px] w-[342px] items-center justify-center rounded-[10px] border border-black/10 bg-white text-[#4B5563] shadow-[2px_4px_4px_rgba(0,0,0,0.18)]">
                <div className="flex items-center gap-3 text-sm font-medium">
                  <Loader2 className="h-4 w-4 animate-spin text-[#6D5AE6]" />
                  Loading your vouchers...
                </div>
              </div>
            ) : purchasedVouchers.length > 0 ? purchasedVouchers.map((item) => (
              <div
                key={item.itemId}
                className="mx-auto h-[120px] w-[342px] rounded-[10px] bg-white p-3 shadow-[2px_4px_4px_rgba(0,0,0,0.25)] font-['Poppins']"
              >
                <div className="flex h-full items-center gap-4">
                  <div className="h-[96px] w-[78px] overflow-hidden rounded-[6px] border border-black/10 bg-[#0E2D73]">
                    <img loading="lazy" decoding="async" src={getImageUrl(item) || FALLBACK} alt={item.brandName} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.src = FALLBACK; }} />
                  </div>
                  <div className="h-[96px] w-[1px] bg-black/20" />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="voucher-tab-card-copy">
                      <h3 className="truncate text-[16px] font-semibold leading-[100%] tracking-[0%] text-black">{item.brandName} E-Gift Cards</h3>
                      <p className="mt-2 text-[40px] font-medium leading-[20px] text-black">₹ {item.unitValue}</p>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <div className="max-w-[150px] truncate rounded-[999px] bg-[#EDE9FE] px-4 py-2 text-[12px] font-semibold leading-[100%] tracking-[0%] text-[#5B3FFF]">
                        {item.cardNumber || "Voucher ready"}
                      </div>
                      <span className="text-[12px] font-semibold leading-[100%] tracking-[0%] text-black/60">{item.expiryDate || "Available now"}</span>
                    </div>
                  </div>
                </div>
              </div>
            )) : (
              <div className="mx-auto flex h-[120px] w-[342px] flex-col items-center justify-center rounded-[10px] border border-black/10 bg-white px-6 text-center shadow-[2px_4px_4px_rgba(0,0,0,0.18)]">
                <Ticket className="mb-2 h-6 w-6 text-[#6D5AE6]" />
                <p className="text-sm font-semibold text-black">No vouchers yet</p>
                <p className="mt-1 text-xs text-black/60">Purchased vouchers will appear here after a successful payment.</p>
              </div>
            )}
          </div>
          )}
        </section>
      </main>

      <AlertDialog
        open={!!itemToDelete}
        onOpenChange={(open) => !open && cancelDelete()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Item?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <span className="font-semibold text-foreground">
                "{itemToDelete?.brandName}"
              </span>{" "}
              from your cart?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelDelete}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={showSuperCoinRemoveDialog}
        onOpenChange={(open) => !open && setShowSuperCoinRemoveDialog(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove your SuperCoins from this purchase?</AlertDialogTitle>
            <AlertDialogDescription>
              Your reserved SuperCoins will not be used for this payment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowSuperCoinRemoveDialog(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                setShowSuperCoinRemoveDialog(false);
                await unholdSuperCoin();
                setRewardMode('cashbackWallet');
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Sticky Buy Now bar (mobile) */}
      {activeTab === "cart" && cartItems.length > 0 && (
        <div className="fixed inset-x-0 bottom-[63px] z-[9000] border-t border-black/10 bg-white/95 px-4 py-2.5 shadow-[0_-6px_18px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-[460px] items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Total</p>
              <p className="text-xl font-extrabold leading-tight tabular-nums text-[var(--cart-primary)]">
                ₹{displayTotal.toFixed(2)}
              </p>
            </div>
            <button
              type="button"
              onClick={onBuyNow}
              disabled={isProcessing || tamperedOrderNumber !== null}
              className="cart-gradient-fill h-11 min-w-[140px] shrink-0 rounded-full px-3 text-[15px] font-bold shadow-md shadow-[rgba(108,92,231,0.25)] transition-all active:scale-[0.97] disabled:opacity-50"
            >
              {buyLabel}
            </button>
          </div>
        </div>
      )}

      {/* Pay-mode sheet */}
      {payOpen && (
        <div className="fixed inset-0 z-[10000] flex items-end justify-center">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/40"
            onClick={() => setPayOpen(false)}
          />
          <div className="cart-color-system relative w-full max-w-[460px] space-y-3 rounded-t-3xl bg-white p-4 pb-6 shadow-[0_-16px_48px_rgba(33,24,74,0.18)]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">You pay</p>
                <p className="text-3xl font-extrabold leading-tight tabular-nums text-[var(--cart-primary)]">
                  ₹{displayTotal.toFixed(2)}
                </p>
                <p className="text-xs font-semibold text-emerald-700">{earnText}</p>
              </div>
              <button
                type="button"
                onClick={() => setPayOpen(false)}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#6B7280]"
              >
                ✕
              </button>
            </div>

            <PayUsingField
              label={activePaymentMethod?.label ?? "UPI"}
              subtext={payMethodSubtext(activePaymentMethod?.code)}
              amountLabel={`Pay ₹${displayTotal.toFixed(2)}`}
              onClick={onPayUsingPressed}
              disabled={isProcessing || tamperedOrderNumber !== null}
              loading={isProcessing}
            />
          </div>
        </div>
      )}

      {/* DPDP C3 checkout acknowledgement (spec section 2) */}
      <ConsentConfirmDialog
        open={c3DialogOpen}
        code="C3"
        screen="checkout"
        record={false}
        title="Before you pay"
        onOpenChange={setC3DialogOpen}
        onConfirm={handleC3DialogConfirm}
      />

      {/* Apply SuperCoins? */}
      <AlertDialog open={scPromptOpen} onOpenChange={setScPromptOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {cartCoinsOnly ? `Pay with ${cartCoinsRequired} SuperCoins?` : `Use ${selectedSCCoins} SuperCoins?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {cartCoinsOnly
                ? "We'll confirm with a quick Flipkart OTP and buy your voucher with SuperCoins. No cash is charged."
                : `Save ₹${scPreviewDeduction.toFixed(2)} now. We'll confirm with a quick Flipkart OTP, then automatically start payment of ₹${displayTotal.toFixed(2)} via ${preferredPayment ? preferenceLabel(preferredPayment, paymentMethods) : "your chosen method"}.`}
            </AlertDialogDescription>
            <p className="pt-1 text-sm text-foreground">{CONSENT_TEXTS.C4}</p>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setScPromptOpen(false);
                setScPreviewOff(true);
                setPayOpen(false);
                void handlePayNow(payViaRef.current);
              }}
            >
              {cartCoinsOnly ? "Pay with cash instead" : "Pay without coins"}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                recordConsentQuietly("C4", "GRANTED", "checkout");
                setScPromptOpen(false);
                setPayOpen(false);
                setPayAfterSC(true);
                void openSuperCoinFlow();
              }}
            >
              {cartCoinsOnly ? "Pay with coins" : "Burn coins and pay"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Footer />
      <MobileBottomNav />

      <PaymentFlowSheet open={paymentSheetOpen && tamperedOrderNumber === null} state="loading" />

      <PayUsingSheet
        open={(choosingPreference || !!payUsingOrder) && tamperedOrderNumber === null}
        orderNumber={payUsingOrder?.orderNumber ?? ""}
        autoStart={payUsingOrder?.preference}
        onPrefer={choosingPreference ? (choice) => {
          setPreferredPayment(choice);
          setSelectedPaymentMethod(choice.kind === "gateway" ? choice.code : "UPI");
          setChoosingPreference(false);
          setScPromptOpen(true);
        } : undefined}
        cashAmount={displayCash}
        methods={paymentMethods}
        amountLabel={`₹${displayTotal.toFixed(2)}`}
        onClose={() => {
          setChoosingPreference(false);
          setPayUsingOrder(null);
        }}
        onLeavePending={() => {
          setPayUsingOrder(null);
          window.location.assign("/orders");
        }}
        onPaid={() => {
          setPayUsingOrder(null);
          window.location.assign("/orders");
        }}
        onTampered={lockTamperedCheckout}
        onCardMethod={(code, inline) => {
          const ref = payUsingOrder?.orderNumber;
          if (!ref) return;
          setSelectedPaymentMethod(code);
          if (!inline) setPayUsingOrder(null);
          startBackendPayment(ref, code, inline);
        }}
        showOtherMethods
      />

      {/* Redeemed → 3·2·1 → payment (cosmetic; always continues) */}
      <SuperCoinRedeemedModal
        open={scRedeemedOpen && tamperedOrderNumber === null}
        onContinue={() => {
          setScRedeemedOpen(false);
          const choice = preferredPayment;
          setPreferredPayment(undefined);
          void handlePayNow(payViaRef.current, choice);
        }}
      />

      <PaymentDetailsSheet
        brandId={sheetBrandId}
        open={sheetOpen && tamperedOrderNumber === null}
        onClose={() => setSheetOpen(false)}
        showAddToCart={false}
        initialAmount={sheetAmount}
        initialQuantity={sheetQuantity}
      />

      {superCoinIdentity && (
        <SuperCoinOTPModal
          checkoutMethod={preferredPayment?.kind === "gateway" ? preferredPayment.code : preferredPayment ? "UPI" : activePaymentMethod?.code ?? selectedPaymentMethod}
          open={superCoinOTPModalOpen && tamperedOrderNumber === null}
          onClose={() => {
            setSuperCoinOTPModalOpen(false);
            if (!superCoinHoldContextRef.current) setPayAfterSC(false);
          }}
          onAuthorized={(context) => {
            superCoinHoldContextRef.current = context;
            setSuperCoinHoldContext(context);
            setSuperCoinAuthorized(true);
            setSuperCoinHoldExpiryMs(context.stampExpiry ?? Date.now() + 15 * 60 * 1000);
            setTransactionTime(
              context.transactionTime ??
                new Date((context.stampExpiry ?? Date.now() + 15 * 60 * 1000) - 15 * 60 * 1000).toISOString()
            );
            saveActiveSuperCoinHold(context);
            if (superCoinOrderNumber) {
              saveSuperCoinHoldForOrder(superCoinOrderNumber, context);
            }
            setSuperCoinOTPModalOpen(false);
            // GA4 supercoin_applied -- fires only on a genuine, fresh OTP
            // authorization, not on rehydrating an existing hold from
            // storage on page reload (see the separate setSuperCoinAuthorized
            // call earlier in this file that does that instead).
            trackEvent("supercoin_applied", {
              coins: context.amount,
              transaction_id: superCoinOrderNumber || undefined,
            });
          }}
          onSwitchToCashback={() => {
            setSuperCoinOTPModalOpen(false);
            setSuperCoinOrderNumber("");
            requestSwitchToCashback();
          }}
          identity={superCoinIdentity}
          merchantWalletId={superCoinMerchantWalletId}
          orderNumber={superCoinOrderNumber || checkoutState.orderNumber || ""}
          displayName={user?.name || "Gift360 Checkout"}
          preloadedBalance={superCoinState.balance}
          maxRedeemable={maxSuperCoinRedeemable}
          initialCoinAmount={selectedSCCoins}
        />
      )}
    </div>
  );
}


