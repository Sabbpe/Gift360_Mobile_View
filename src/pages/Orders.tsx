import { gccIssuanceState } from "@/lib/gccOrderState";
import PageBackdrop from "@/components/PageBackdrop";
import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import { useAuthContext } from "@/contexts/AuthContext";
import { giftcardApiClient } from "@/lib/valuedesignApi";
import { fetchNewOrders } from "@/api/orderApi";
import { ScratchCard } from "@/components/ScratchCard";
import { FloatingCoins } from "@/components/FloatingCoins";
import CanvasText from "@/components/CanvasText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tag, ShoppingBag, Clock, CheckCircle, XCircle, RefreshCw,
  ChevronDown, ChevronUp, BookOpen, CheckCircle2, Calendar,
  CreditCard, Lock, AlertTriangle, Loader2, RotateCcw, ArrowLeft,
  Coins,
} from "lucide-react";
import superCoinIcon from "@/assets/SuperCOin-removebg-preview.png";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { getImageUrl as getImageUrlUtil, FALLBACK_IMAGE } from "@/utils/imageUrl";
import { getCardItems } from "@/api/giftingApi";
import {
  readCardTerminalState,
  readOrderItemTerminalState,
} from "@/lib/voucherStateStore";
import { promptFeedback } from "@/components/FeedbackOrchestrator";
import RedeemWebsiteCta from "@/components/RedeemWebsiteCta";
import { useResolvedRedemptionWebsite } from "@/hooks/useResolvedRedemptionWebsite";

const FALLBACK = FALLBACK_IMAGE;
const REDEEMED_KEY = "g360_redeemed_vouchers";

// ── Map API order ─────────────────────────────────────────────────────────────
const mapOrder = (order: any) => {
  const mappedItems = Array.isArray(order?.items)
    ? order.items.map((item: any) => {
        const groups = Array.isArray(item?.gift_voucher_item_coupon_details)
          ? item.gift_voucher_item_coupon_details : [];
        const coupons = groups.map((g: any) => ({
          coupon_id: g?.coupon_id || "",
          activation_code: g?.activation_code || "",
          activation_url: g?.activation_url || "",
          vd_raw_response: {
            brand_details: [{
              product_name: item?.meta?.brand_name || "",
              items: Array.isArray(g?.items) ? g.items : [],
            }],
          },
        }));
        return { ...item, coupons, meta: item?.meta || {} };
      })
    : [];
  return {
    ...order,
    items: mappedItems,
    total_amount: Number(order?.pricing?.final_payable ?? order?.pricing?.subtotal ?? order?.total_amount ?? 0),
  };
};

// ── Helpers ───────────────────────────────────────────────────────────────────
// A voucher is considered "issued" when at least one order item carries a
// coupon group (mapOrder collapses gift_voucher_item_coupon_details -> coupons),
// or the item's provider status reached COMPLETE.
const hasIssuedVoucher = (order: any): boolean =>
  (order?.items || []).some((it: any) =>
    (it?.coupons?.length ?? 0) > 0 ||
    String(it?.providerStatus || it?.provider_status || "").toUpperCase() === "COMPLETE"
  );

const getImageUrl = (meta: any): string => {
  return getImageUrlUtil(meta) || FALLBACK;
};

interface VoucherView {
  key: string; cardNumber: string; cardPin: string; expiryDate: string; amount: string;
  orderItemId: string; isScratched: boolean; isGift: boolean; brandName: string;
  itemId?: string;
  activationCode?: string;
  activationUrl?: string;
  regionalCurrency?: "AED" | "SAR" | "OMR";
}

/** QwikGift obs #3: customer-friendly failure text carried on the order item. */
const itemFailureMessage = (item: any): string | null => {
  const explicit = item?.failureMessage || item?.failure_message || item?.providerFailureMessage;
  if (explicit) return explicit;
  const status = String(item?.providerStatus || item?.provider_status || "").toUpperCase();
  if (status === "REFUND_REQUIRED") return "The voucher could not be issued. The payment needs refund review.";
  if (status === "REVIEW_REQUIRED") return "Voucher issuance is under review.";
  const code = String(item?.lastEvcResponseCode || item?.last_evc_response_code || item?.providerErrorCode || "").toUpperCase();
  if (status === "FAILED" || status === "ACTIVATE_ERROR" || status === "CLOSED") {
    if (code.includes("5315") || code.includes("DISABL")) {
      return "This gift card is currently unavailable. If any amount was debited, it will be refunded.";
    }
    if (code.includes("SWEEP_EXHAUSTED") || code.includes("TRANSPORT")) {
      return "We couldn't confirm this voucher with the brand. If any amount was paid, it will be refunded.";
    }
    return "This voucher could not be issued. If any amount was paid, it will be refunded.";
  }
  return null;
};

const extractVouchers = (order: any, cardItemsByOrderItem?: Record<string, any[]>): VoucherView[] => {
  const results: VoucherView[] = [];
  for (const item of (order?.items || [])) {
    (item?.coupons || []).forEach((c: any, ci: number) => {
      // card_items comes from GET /coupons/card-items (fetched separately -
      // see the useEffect in VoucherCard/SuperCoinVoucherCard below), one
      // entry per physical card, matched to the vd_raw_response items array
      // by position (cardIndex === vi - see the field-name note below for
      // why this is camelCase, not snake_case).
      //
      // PREVIOUSLY this read c?.card_items directly off the order object,
      // expecting the order-details response to already contain it - it
      // never did, so matchingCardItem was always undefined and every card
      // silently fell back to the shared, whole-order-item flags below.
      // Worse, isScratched below didn't even attempt the per-card lookup -
      // it read the shared flag unconditionally. Combined, that meant:
      // scratch ONE card in a 2+ card order, and the shared is_scratched
      // flag flips, so EVERY card (including untouched ones) displays as
      // scratched/revealed - or, if a gift on a sibling card was attempted,
      // gets rejected as "already revealed" purely because of a completely
      // different card. Fixed on both fronts below.
      const cardItems: any[] = cardItemsByOrderItem?.[item.order_item_id]
        ?? (Array.isArray(c?.card_items) ? c.card_items : []);
      (c?.vd_raw_response?.brand_details || []).forEach((b: any) => {
        (b?.items || []).forEach((v: any, vi: number) => {
          const voucherCurrency = v?.currency ?? item?.meta?.currency_code;
          // NOTE: getCardItems() (GET /coupons/card-items) returns
          // CardItemDTO, a Java/Jackson object serialized as camelCase
          // (itemId, cardIndex, isGift, isScratched) - NOT snake_case.
          // Matching on ci2?.card_index (etc.) below was always undefined
          // against this real response shape, silently falling back to the
          // shared item-level flags every time regardless of whether the
          // endpoint call itself succeeded - confirmed via DB: both cards
          // stayed is_scratched=0 after a "successful" scratch() call,
          // proving the per-card branch was never actually reached.
          const matchingCardItem = cardItems.find((ci2: any) => ci2?.cardIndex === vi);
          // Terminal-state union across ALL sources: the shared order-item
          // flag (written by the legacy no-itemId path), the per-card flag
          // (written when an itemId was known), AND the local floor recorded
          // on every confirmed reveal/gift. The write path picks ONE server
          // table while a later read can land on the OTHER (card-items fetch
          // failed vs succeeded) - previously that flip reset a
          // revealed/gifted voucher back to PENDING.
          const localState = matchingCardItem
            ? readCardTerminalState(matchingCardItem.itemId)
            : readOrderItemTerminalState(item.order_item_id);
          results.push({
            key: `${item.order_item_id}-${ci}-${vi}`,
            orderItemId: item.order_item_id || "",
            brandName: item?.meta?.brand_name || "",
            cardNumber: v?.getCardNo || "",
            cardPin: v?.getCardPin || "",
            expiryDate: v?.getExpiryDate || "",
            amount: v?.balanceTotal || "",
            regionalCurrency: voucherCurrency === "AED" || voucherCurrency === "SAR" || voucherCurrency === "OMR"
              ? voucherCurrency : undefined,
            activationCode: c?.activation_code || "",
            activationUrl: c?.activation_url || "",
            isScratched:
              Boolean(item.is_scratched) ||
              Boolean(matchingCardItem?.isScratched) ||
              localState === "SCRATCHED",
            isGift:
              Boolean(item.is_gift) ||
              Boolean(matchingCardItem?.isGift) ||
              localState === "GIFTED",
            itemId: matchingCardItem?.itemId,
          });
        });
      });
    });
  }
  return results;
};

// Balance check — Shubhang to build: GET /api/v1/voucher/balance-check?cardNo={cardNo}
// Returns: { balance: string, status: "ACTIVE"|"USED" }
const checkVoucherBalance = async (cardNo: string) => {
  const res = await giftcardApiClient.get(`/v1/voucher/balance-check?cardNo=${encodeURIComponent(cardNo)}`);
  return res.data as { balance: string; status: string };
};

// ── Redeem Sheet ──────────────────────────────────────────────────────────────
function RedeemSheet({
  vouchers, brandName, redeemSteps, redemptionWebsite, brandId, onClose, onConfirmed,
}: {
  vouchers: VoucherView[]; brandName: string; redeemSteps?: string | null;
  redemptionWebsite?: string | null; brandId?: string | null;
  onClose: () => void; onConfirmed: () => void;
}) {
  const [step, setStep] = useState<"details" | "steps">("details");
  const [checkState, setCheckState] = useState<"idle" | "checking" | "used" | "active" | "error">("idle");
  const [balances, setBalances] = useState<Record<string, string>>({});
  // Same resolver the revealed cards use: meta value for new orders, brand
  // endpoint fallback for older ones.
  const website = useResolvedRedemptionWebsite(redemptionWebsite, brandId, true);

  const handleCheck = async () => {
    if (!vouchers.length) { onConfirmed(); onClose(); return; }
    setCheckState("checking");
    try {
      const results = await Promise.all(
        vouchers.map(v => checkVoucherBalance(v.cardNumber).then(r => ({ cardNo: v.cardNumber, balance: r.balance })))
      );
      const map: Record<string, string> = {};
      results.forEach(r => { map[r.cardNo] = r.balance; });
      setBalances(map);
      const allZero = results.every(r => parseFloat(r.balance) === 0);
      setCheckState(allZero ? "used" : "active");
      if (allZero) setTimeout(() => { onConfirmed(); onClose(); }, 1200);
    } catch {
      setCheckState("error");
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl max-h-[88vh] overflow-y-auto shadow-g-card-lg"
        style={{ animation: "g-slide-up 0.4s cubic-bezier(.32,.72,.34,1) both" }}>
        <div className="p-5">
          <div className="w-10 h-1.5 rounded-full bg-border mx-auto mb-4" />

          {/* Tabs */}
          <div className="flex bg-muted rounded-2xl p-1 mb-5">
            {[{ id: "details", label: "Voucher Details" }, ...(redeemSteps || website ? [{ id: "steps", label: "How to Redeem" }] : [])].map(t => (
              <button key={t.id} onClick={() => setStep(t.id as any)}
                className={`flex-1 py-2 rounded-xl font-bold text-xs transition-all ${step === t.id ? "shadow-g-tile" : ""}`}
                style={step === t.id ? { background: "linear-gradient(90deg, #7b5cff, #5a4bff)", color: "white" } : { color: "#888888" }}>
                {t.label}
              </button>
            ))}
          </div>

          {step === "details" ? (
            <>
              <h3 className="text-base font-extrabold mb-4">{brandName}</h3>

              {/* Voucher codes — gated by scratch/gift state */}
              <div className="space-y-3 mb-5">
                {vouchers.map((v, i) => {
                  const bal = balances[v.cardNumber];
                  const isUsed = bal !== undefined && parseFloat(bal) === 0;
                  const isLocked = v.isGift;
                  const isRevealed = v.isScratched;
                  return (
                    <div key={v.key} className="rounded-2xl border border-border p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wide" style={{ color: "#888888" }}>Voucher {vouchers.length > 1 ? i + 1 : ""}</p>
                        {isLocked ? (
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">🎁 Gifted</span>
                        ) : bal !== undefined ? (
                          <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${isUsed ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                            {isUsed ? "✓ USED" : <>Balance: <CanvasText value={`₹${bal}`} /></>}
                          </span>
                        ) : (
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-primary/10 text-primary"><CanvasText value={`₹${v.amount}`} /></span>
                        )}
                      </div>
                      {isLocked ? (
                        <div className="bg-muted rounded-xl p-4 flex items-center gap-2">
                          <Lock size={14} style={{ color: "#888888" }} />
                          <p className="text-xs font-semibold" style={{ color: "#888888" }}>This voucher was gifted — the code was sent only to the recipient.</p>
                        </div>
                      ) : !isRevealed ? (
                        <div className="bg-muted rounded-xl p-4 flex items-center gap-2">
                          <Lock size={14} style={{ color: "#888888" }} />
                          <p className="text-xs font-semibold" style={{ color: "#888888" }}>Reveal your code in View Vouchers, use it, then tap "Mark as Redeemed".</p>
                        </div>
                      ) : (
                        <>
                          <div className="bg-muted rounded-xl p-3">
                            <div className="flex items-center gap-1.5 mb-1"><CreditCard size={12} style={{ color: "#7b5cff" }} /><p className="text-[11px] font-semibold" style={{ color: "#888888" }}>Card Number</p></div>
                            <p className="font-mono font-black text-lg tracking-widest text-foreground break-all">{v.cardNumber || "—"}</p>
                          </div>
                          {v.cardPin && (
                            <div className="bg-muted rounded-xl p-3">
                              <div className="flex items-center gap-1.5 mb-1"><Lock size={12} style={{ color: "#7b5cff" }} /><p className="text-[11px] font-semibold" style={{ color: "#888888" }}>PIN</p></div>
                              <p className="font-mono font-black text-lg tracking-widest text-foreground">{v.cardPin}</p>
                            </div>
                          )}
                        </>
                      )}
                      {v.expiryDate && <p className="text-xs" style={{ color: "#888888" }}>Expires: <span className="font-bold" style={{ color: "#1a1a1a" }}>{v.expiryDate}</span></p>}
                    </div>
                  );
                })}
              </div>

              {/* Status messages */}
              {checkState === "used" && (
                <div className="mb-4 p-3 rounded-2xl bg-green-50 dark:bg-green-900/20 border border-green-200 flex items-center gap-3">
                  <CheckCircle2 size={18} className="text-green-600 shrink-0" />
                  <p className="text-sm font-bold text-green-800 dark:text-green-300">Voucher confirmed used! Moving to Redeemed...</p>
                </div>
              )}
              {checkState === "active" && (
                <div className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 flex items-start gap-3">
                  <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-amber-800 dark:text-amber-300">Voucher not yet used</p>
                    <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">This voucher still has balance. Please use it at the merchant first.</p>
                  </div>
                </div>
              )}
              {checkState === "error" && (
                <div className="mb-4 p-3 rounded-2xl bg-muted border border-border flex items-start gap-3">
                  <AlertTriangle size={18} style={{ color: "#888888" }} className="shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold" style={{ color: "#1a1a1a" }}>Balance check unavailable</p>
                    <p className="text-xs mt-0.5" style={{ color: "#888888" }}>Cannot verify automatically. Confirm manually if you've used this voucher at the merchant.</p>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 h-12 rounded-2xl font-bold" onClick={onClose}>Close</Button>
                {checkState === "error" ? (
                  <Button className="flex-1 h-12 rounded-2xl font-bold"
                    style={{ background: "linear-gradient(90deg, #ff8aa0, #7b5cff)" }}
                    onClick={() => { onConfirmed(); onClose(); }}>
                    Mark as Redeemed
                  </Button>
                ) : checkState === "active" ? (
                  <Button className="flex-1 h-12 rounded-2xl font-bold opacity-50 cursor-not-allowed" disabled>
                    Not Used Yet
                  </Button>
                ) : (
                  <Button className="flex-1 h-12 rounded-2xl font-bold flex items-center justify-center gap-2"
                    style={{ background: "linear-gradient(90deg, #ff8aa0, #7b5cff)" }}
                    onClick={handleCheck}
                    disabled={checkState === "checking" || checkState === "used"}>
                    {checkState === "checking" ? <><Loader2 size={16} className="g-spin" />Checking...</> : "Mark as Redeemed"}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <h3 className="text-base font-extrabold mb-4 flex items-center gap-2">
                <BookOpen size={16} className="text-primary" />How to Redeem at {brandName}
              </h3>
              <div className="text-sm leading-relaxed font-medium whitespace-pre-line mb-3" style={{ color: "#888888" }}>
                {redeemSteps || "Open the brand's redemption website and enter your voucher code."}
              </div>
              <RedeemWebsiteCta
                url={website}
                brandName={brandName}
                className="mb-3"
              />
              <Button className="w-full h-12 rounded-2xl font-bold" onClick={() => setStep("details")}>Back to Voucher Details</Button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

// Fetches per-card gift/scratch state for every item in an order, keyed by
// order_item_id, so extractVouchers() can resolve each physical card's own
// real status instead of the shared, whole-order-item flags. Shared by both
// VoucherCard and SuperCoinVoucherCard below.
function useCardItemsForOrder(order: any, clientId: string): Record<string, any[]> {
  const [cardItemsByOrderItem, setCardItemsByOrderItem] = useState<Record<string, any[]>>({});

  useEffect(() => {
    if (!order?.items?.length || !clientId) return;
    let cancelled = false;

    Promise.allSettled(
      order.items.map((item: any) =>
        getCardItems(clientId, item.order_item_id).then((cardItems) => ({
          orderItemId: item.order_item_id,
          cardItems,
        }))
      )
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, any[]> = {};
      for (const result of results) {
        if (result.status === "fulfilled") {
          next[result.value.orderItemId] = result.value.cardItems;
        }
        // Failure for one item is left out of `next` - extractVouchers()
        // falls back to the old shared-flag behavior for that item only,
        // rather than breaking the whole card over one bad fetch.
      }
      setCardItemsByOrderItem(next);
      // The vouchers just arrived from the backend — this is the "fetched"
      // moment. Prompt for feedback now, before the customer reveals/gifts.
      const fetchedAny = results.some(
        (r) =>
          r.status === "fulfilled" &&
          Array.isArray(r.value?.cardItems) &&
          r.value.cardItems.length > 0
      );
      if (fetchedAny) promptFeedback("voucher-fetched");
    });

    return () => {
      cancelled = true;
    };
  }, [order?.order_id, clientId]);

  return cardItemsByOrderItem;
}

// ── Voucher Card (PAID, not redeemed) ─────────────────────────────────────────
function VoucherCard({ order, expanded, onToggle, onRedeemed, clientId }: {
  order: any; expanded: boolean; onToggle: () => void; onRedeemed: (order: any, vouchers: VoucherView[]) => void; clientId: string;
}) {
  const [showSheet, setShowSheet] = useState(false);
  const item = order.items?.[0];
  const meta = item?.meta || {};
  const issueMessage = itemFailureMessage(item);
  const issuance = gccIssuanceState(order);
  const brandName = meta.brand_name || `Order #${(order.order_number || "").slice(-8)}`;
  const imageUrl = getImageUrl(meta);
  const redeemSteps = meta.redeem_steps || meta.RedeemSteps || meta.how_to_redeem || null;
  const redemptionWebsite = meta.redemption_website || meta.redemptionWebsite || null;
  // Orders API carries brand_id at the item level; its meta snapshot may omit it.
  const metaBrandId = item?.brand_id || meta.brand_id || meta.brandId || null;
  const cardItemsByOrderItem = useCardItemsForOrder(order, clientId);
  const vouchers = extractVouchers(order, cardItemsByOrderItem);
  const revealedAny = vouchers.some(v => v.isScratched);
  // Show the vouchers' own real, redeemable face value (summed across all
  // physical cards on this order) rather than what was actually paid.
  // These can genuinely differ -- e.g. a SuperCoin-subsidized purchase pays
  // less cash than the voucher is worth -- and showing the paid amount here
  // was both misleading (customers reasonably read this number as the
  // voucher's value) and inconsistent with the expanded view directly below
  // it, which already correctly shows each card's real balanceTotal.
  const voucherValue = vouchers.reduce((sum, v) => sum + (Number(v.amount) || 0), 0);
  const paidAmount = voucherValue > 0
    ? voucherValue
    : Number(order?.pricing?.final_payable ?? order?.total_amount ?? 0);
  const dateStr = order.created_at ? format(new Date(order.created_at), "MM/yyyy - hh:mma") : "";

  return (
    <>
       <div
         className="bg-white overflow-hidden w-full"
         style={{
           borderRadius: 12,
           boxShadow: "0px 4px 16px -6px rgba(0, 0, 0, 0.12)",
         }}
       >
        <div className="p-2 flex flex-col items-center text-center">
          <div className="w-[64px] h-[64px] flex items-center justify-center bg-muted rounded-lg overflow-hidden mb-2">
            <img loading="lazy" decoding="async" src={imageUrl} alt={brandName} className="w-full h-full object-contain"
              onError={e => { (e.target as HTMLImageElement).src = FALLBACK; }} />
          </div>
          <p className="font-semibold text-[12px] leading-4 text-black truncate w-full">{brandName}</p>
          <p className="font-normal text-[11px] text-black mt-0.5">
            {vouchers[0]?.regionalCurrency ? <CanvasText value={`${vouchers[0].regionalCurrency} ${paidAmount.toFixed(2)}`} /> : <CanvasText value={`₹${paidAmount.toFixed(0)}`} />}
          </p>
          {issuance === "GCC_PROCESSING" && <p className="text-[11px] text-amber-700">Processing</p>}
          {issuance === "REVIEW_REQUIRED" && <p className="text-[11px] text-amber-700">Under review</p>}
          {/* Only show Redeem once at least one card has actually been
              revealed - opening "Mark as Redeemed" / redeem instructions
              before the customer has even seen a real code is premature and
              confusing (nothing to redeem yet). */}
          {revealedAny && (
            <button
              onClick={() => setShowSheet(true)}
              className="w-full h-[24px] mt-2 rounded-[14px] font-semibold text-[11px] text-white flex items-center justify-center"
              style={{ background: "linear-gradient(90deg, #6354D3 0%, #7b5cff 100%)" }}
            >
              Redeem
            </button>
          )}
          {dateStr && (
            <p className="text-[9px] leading-2.5 font-normal mt-1" style={{ color: "#5E5E5E" }}>{dateStr}</p>
          )}
        </div>
      </div>
      {(!issuance || issuance === "COMPLETE") && <button
        onClick={onToggle}
        className="w-full text-center text-[11px] font-medium py-1.5 flex items-center justify-center gap-1"
        style={{ color: "#7b5cff" }}
      >
        {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {expanded ? "Hide" : "View Vouchers"}
      </button>}

      {expanded && (!issuance || issuance === "COMPLETE") && (
        <div className="px-2 pb-3">
          {vouchers.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {vouchers.map((v, i) => (
                <div key={v.key} className="w-[172px]">
                  <ScratchCard cardNumber={v.cardNumber} cardPin={v.cardPin}
                    expiryDate={v.expiryDate} amount={v.amount} index={i}
                    regionalCurrency={v.regionalCurrency} redeemSteps={meta.redeem_steps}
                    brandName={v.brandName}
                    orderItemId={v.orderItemId}
                    itemId={v.itemId}
                    activationCode={v.activationCode}
                    activationUrl={v.activationUrl}
                    orderNumber={order.order_number}
                    clientId={clientId}
                    redemptionWebsite={redemptionWebsite}
                    brandId={metaBrandId}
                    initialState={v.isScratched ? "SCRATCHED" : v.isGift ? "GIFTED" : "PENDING"}
                    compact />
                </div>
              ))}
            </div>
          ) : issueMessage ? (
            <div className="p-2 bg-red-50 rounded-xl border border-red-200 text-[11px] text-red-700 font-medium">
              {issueMessage}
            </div>
          ) : (
            <div className="p-2 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800 font-medium">
              ⏳ Voucher is being issued by the brand — most orders complete in 2–5 minutes.
              Tap "View Vouchers" again or refresh to check.
            </div>
          )}
        </div>
      )}

      {showSheet && (
        <RedeemSheet vouchers={vouchers} brandName={brandName} redeemSteps={redeemSteps}
          redemptionWebsite={redemptionWebsite} brandId={metaBrandId}
          onClose={() => setShowSheet(false)}
          onConfirmed={() => { onRedeemed(order, vouchers); setShowSheet(false); }} />
      )}
    </>
  );
}

// ── SuperCoin Voucher Card ───────────────────────────────────────────────────
function SuperCoinVoucherCard({ order, expanded, onToggle, onRedeemed, clientId }: {
  order: any; expanded: boolean; onToggle: () => void; onRedeemed: (order: any, vouchers: VoucherView[]) => void; clientId: string;
}) {
  const [showSheet, setShowSheet] = useState(false);
  const item = order.items?.[0];
  const meta = item?.meta || {};
  const brandName = meta.brand_name || `Order #${(order.order_number || "").slice(-8)}`;
  const imageUrl = getImageUrl(meta);
  const redeemSteps = meta.redeem_steps || meta.RedeemSteps || meta.how_to_redeem || null;
  const redemptionWebsite = meta.redemption_website || meta.redemptionWebsite || null;
  const metaBrandId = item?.brand_id || meta.brand_id || meta.brandId || null;
  const cardItemsByOrderItem = useCardItemsForOrder(order, clientId);
  const vouchers = extractVouchers(order, cardItemsByOrderItem);
  const revealedAny = vouchers.some(v => v.isScratched);
  const coinsRedeemed = Number(order?.pricing?.coins_redeemed ?? 0);
  const dateStr = order.created_at ? format(new Date(order.created_at), "MM/yyyy - hh:mma") : "";

  return (
    <>
       <div
         className="bg-white overflow-hidden w-full"
         style={{
           borderRadius: 12,
           boxShadow: "0px 4px 16px -6px rgba(0, 0, 0, 0.12)",
         }}
       >
        <div className="p-2 flex flex-col items-center text-center">
          <div className="w-[64px] h-[64px] flex items-center justify-center bg-muted rounded-lg overflow-hidden mb-2">
            <img loading="lazy" decoding="async" src={imageUrl} alt={brandName} className="w-full h-full object-contain"
              onError={e => { (e.target as HTMLImageElement).src = FALLBACK; }} />
          </div>
          <p className="font-semibold text-[12px] leading-4 text-black truncate w-full">{brandName}</p>
          {coinsRedeemed > 0 && (
            <p className="font-bold text-[12px] text-[#7C3AED] mt-0.5 flex items-center gap-1">
              <CanvasText value={String(coinsRedeemed)} /> <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="h-3.5 w-3.5 inline-block" />
            </p>
          )}
          {/* Only show Redeem once at least one card has actually been
              revealed - see VoucherCard's identical fix above. */}
          {revealedAny && (
            <button
              onClick={() => setShowSheet(true)}
              className="w-full h-[24px] mt-2 rounded-[14px] font-semibold text-[11px] text-white flex items-center justify-center"
              style={{ background: "linear-gradient(90deg, #6354D3 0%, #7b5cff 100%)" }}
            >
              Redeem
            </button>
          )}
          {dateStr && (
            <p className="text-[9px] leading-2.5 font-normal mt-1" style={{ color: "#5E5E5E" }}>{dateStr}</p>
          )}
        </div>
      </div>
      <button
        onClick={onToggle}
        className="w-full text-center text-[11px] font-medium py-1.5 flex items-center justify-center gap-1"
        style={{ color: "#7b5cff" }}
      >
        {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {expanded ? "Hide" : "View Vouchers"}
      </button>

      {expanded && (
        <div className="px-2 pb-3">
          {vouchers.length === 0 ? (
            <p className="text-xs text-center py-4" style={{ color: "#888888" }}>Voucher details are being processed</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {vouchers.map((v, i) => (
                <div key={v.key} className="w-[172px]">
                  <ScratchCard cardNumber={v.cardNumber} cardPin={v.cardPin}
                    expiryDate={v.expiryDate} amount={v.amount} index={i}
                    regionalCurrency={v.regionalCurrency} redeemSteps={meta.redeem_steps}
                    brandName={v.brandName}
                    orderItemId={v.orderItemId}
                    itemId={v.itemId}
                    activationCode={v.activationCode}
                    activationUrl={v.activationUrl}
                    orderNumber={order.order_number}
                    clientId={clientId}
                    redemptionWebsite={redemptionWebsite}
                    brandId={metaBrandId}
                    initialState={v.isScratched ? "SCRATCHED" : v.isGift ? "GIFTED" : "PENDING"}
                    compact />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showSheet && (
        <RedeemSheet
          vouchers={vouchers}
          brandName={brandName}
          redeemSteps={redeemSteps}
          redemptionWebsite={redemptionWebsite}
          brandId={metaBrandId}
          onClose={() => setShowSheet(false)}
          onConfirmed={() => { onRedeemed(order, vouchers); setShowSheet(false); }} />
      )}
    </>
  );
}

// ── Pending Card ──────────────────────────────────────────────────────────────
function PendingCard({ order }: { order: any }) {
  const item = order.items?.[0];
  const meta = item?.meta || {};
  const brandName = meta.brand_name || `Order #${(order.order_number || "").slice(-8)}`;
  const imageUrl = getImageUrl(meta);
  const amount = Number(order?.pricing?.final_payable ?? order?.total_amount ?? 0);
  const dateStr = order.created_at ? format(new Date(order.created_at), "MM/yyyy - hh:mma") : "";
  const { toast } = useToast();
  const isTampered = order.status?.toUpperCase() === "TAMPERED";

  const handleRetry = () => {
    toast({ title: "Retry Payment", description: "Please go to cart to retry payment for this order.", duration: 3000 });
  };

  return (
    <div
      className="bg-white overflow-hidden"
      style={{
        border: isTampered ? "1px solid #ef4444" : "0.5px solid #A1A1A1",
        boxShadow: "4px 4px 4px rgba(0, 0, 0, 0.25)",
        borderRadius: 10,
      }}
    >
      <div className="flex items-start p-3 gap-2.5" style={{ minHeight: 90 }}>
        <div className="w-[50px] h-[70px] shrink-0 flex items-center justify-center bg-muted rounded-lg overflow-hidden">
          <img loading="lazy" decoding="async" src={imageUrl} alt={brandName} className="w-full h-full object-contain"
            onError={e => { (e.target as HTMLImageElement).src = FALLBACK; }} />
        </div>
        <div className="flex-1 min-w-0 self-stretch flex flex-col justify-between">
          <div>
            <p className="font-semibold text-sm leading-5 text-black truncate">{brandName}</p>
            <p className="font-normal text-[12px] leading-[16px] text-black mt-0.5"><CanvasText value={`₹${amount.toFixed(0)}`} /></p>
            <div className="flex items-center gap-1 mt-0.5">
              <Badge variant="outline" className="text-[11px] py-0 flex items-center gap-1"
                style={{
                  background: isTampered ? "#fef2f2" : "#fef3c7",
                  color: isTampered ? "#991b1b" : "#92400e",
                  border: isTampered ? "1px solid #fca5a5" : "1px solid #fcd34d",
                }}>
                <AlertTriangle size={8} />{isTampered ? "TAMPERED" : "PENDING"}
              </Badge>
            </div>
          </div>
          {isTampered ? (
            <p className="text-[11px] font-medium text-red-600 mt-1 leading-4">
              Please write to <span className="font-bold">gift360@gift360.io</span> regarding this order.
            </p>
          ) : (
            <button
              onClick={handleRetry}
              className="w-[80px] h-[26px] rounded-[16px] font-semibold text-[12px] text-white flex items-center justify-center gap-1"
              style={{ background: "linear-gradient(90deg, #FD79A8 0%, #B96BC6 50%, #6C5CE7 100%)" }}
            >
              <RotateCcw size={11} />Retry
            </button>
          )}
          {dateStr && (
            <p className="text-[9px] leading-2.5 font-normal" style={{ color: "#5E5E5E" }}>{dateStr}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Redeemed Card ─────────────────────────────────────────────────────────────
function RedeemedCard({ item }: { item: any }) {
  const vouchers: VoucherView[] = item.vouchers || [];
  const dateStr = item.redeemedAt ? format(new Date(item.redeemedAt), "MM/yyyy - hh:mma") : "";
  return (
    <div
      className="bg-white overflow-hidden"
      style={{
        border: "0.5px solid #A1A1A1",
        boxShadow: "4px 4px 4px rgba(0, 0, 0, 0.25)",
        borderRadius: 10,
      }}
    >
      <div className="flex items-start p-3 gap-2.5" style={{ minHeight: 90 }}>
        <div className="w-[50px] h-[70px] shrink-0 flex items-center justify-center bg-muted rounded-lg overflow-hidden">
          <img loading="lazy" decoding="async" src={item.image || getImageUrl(item.meta)} alt={item.brandName} className="w-full h-full object-contain"
            onError={e => { (e.target as HTMLImageElement).src = FALLBACK; }} />
        </div>
        <div className="flex-1 min-w-0 self-stretch flex flex-col justify-between">
          <div>
            <p className="font-semibold text-sm leading-5 text-black truncate">{item.brandName}</p>
            <p className="font-normal text-[12px] leading-[16px] text-black mt-0.5"><CanvasText value={`₹${item.amount?.toLocaleString("en-IN")}`} /></p>
            <span className="inline-block mt-0.5 bg-green-100 text-green-700 text-[11px] font-bold px-1.5 py-0 rounded-full">REDEEMED</span>
          </div>
          {vouchers.length > 0 && (
            <div className="space-y-0.5">
              {vouchers.map((v, i) => (
                <p key={i} className="font-mono text-[11px] font-medium truncate" style={{ color: "#888888" }}>
                  {v.cardNumber || "—"}
                </p>
              ))}
            </div>
          )}
          {dateStr && (
            <p className="text-[9px] leading-2.5 font-normal" style={{ color: "#5E5E5E" }}>Redeemed {dateStr}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Redeemed voucher card ──────────────────────────────────────────────────────
function RedeemedVoucherCard({ entry, expanded, onToggle }: {
  entry: any; expanded: boolean; onToggle: () => void;
}) {
  const meta = entry.vouchers?.[0]?.vd_raw_response;
  return (
    <div className={`g-card overflow-hidden cursor-pointer transition-all duration-300 ${expanded ? "col-span-3" : ""}`}
      onClick={onToggle}>
      <div className="relative overflow-hidden">
        <div className="h-28 sm:h-36 bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center p-3">
          <img loading="lazy" decoding="async" src={entry.image || FALLBACK} alt={entry.brandName}
            className="max-h-full max-w-full object-contain drop-shadow-md"
            onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK; }} />
        </div>
        <div className="absolute top-2 right-2">
          <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-[11px] font-bold px-2 py-0.5 rounded-full">
            <CheckCircle size={10} /> Redeemed
          </span>
        </div>
      </div>
      <div className="px-3 py-3">
        <p className="text-xs font-extrabold truncate" style={{ color: "#1a1a1a" }}>{entry.brandName}</p>
        <p className="text-[12px] font-semibold" style={{ color: "#7b5cff" }}><CanvasText value={`₹${entry.amount}`} /></p>
        <p className="text-[11px] font-medium mt-1" style={{ color: "#888888" }}>
          Redeemed {entry.redeemedAt ? format(new Date(entry.redeemedAt), "dd MMM") : ""}
        </p>
      </div>
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ icon: Icon, title, subtitle, action }: {
  icon: any; title: string; subtitle: string; action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-16">
      <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4"
        style={{ background: "linear-gradient(135deg, rgba(123, 92, 255, 0.1), rgba(255, 138, 160, 0.1))" }}>
        <Icon className="h-10 w-10" style={{ color: "#7b5cff" }} />
      </div>
      <h2 className="text-xl font-extrabold mb-2" style={{ color: "#1a1a1a" }}>{title}</h2>
      <p className="text-sm font-medium mb-6" style={{ color: "#888888" }}>{subtitle}</p>
      {action}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
type OrderTab = "vouchers" | "pending" | "redeemed";
type VoucherSubTab = "cash" | "supercoin";

export default function Orders() {
  const { user, isAuthenticated } = useAuthContext();
  return <OrdersContent key={isAuthenticated ? user?.clientId : "signed-out"} />;
}

function OrdersContent() {
  const { user, isAuthenticated } = useAuthContext();
  const [, setLocation] = useLocation();
  const [orderTab, setOrderTab] = useState<OrderTab>("vouchers");
  const [voucherSubTab, setVoucherSubTab] = useState<VoucherSubTab>("cash");
  const [cashOrders, setCashOrders] = useState<any[]>([]);
  const [superCoinOrders, setSuperCoinOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [successOrder, setSuccessOrder] = useState<any | null>(null);
  const gccRedeemedKey = user?.clientId ? `${REDEEMED_KEY}:gcc:${user.clientId}` : undefined;
  const [redeemed, setRedeemed] = useState<any[]>(() => {
    try {
      const legacy = JSON.parse(localStorage.getItem(REDEEMED_KEY) || "[]");
      const legacyIndia = legacy.filter((entry: { vouchers?: VoucherView[] }) =>
        !entry.vouchers?.some(voucher => voucher.regionalCurrency));
      const gcc = gccRedeemedKey ? JSON.parse(localStorage.getItem(gccRedeemedKey) || "[]") : [];
      return [...gcc, ...legacyIndia];
    } catch {
      return [];
    }
  });

  // silent === true: reload data in place (no spinner, no error screen, keeps
  // the list and expanded card as they are). Used after a reveal. Anything
  // else (e.g. a button click passing the event) is a normal full reload.
  const requestState = useRef({ active: false, inFlight: false });
  useEffect(() => {
    const state = requestState.current;
    state.active = true;
    return () => { state.active = false; };
  }, []);

  const fetchOrders = useCallback(async (silent?: unknown) => {
    const quiet = silent === true;
    if (!user?.clientId) { setCashOrders([]); setSuperCoinOrders([]); return; }
    const state = requestState.current;
    if (state.inFlight) return;
    state.inFlight = true;
    if (!quiet) { setLoading(true); setError(false); }
    try {
      const [cashRes, scRes, gccRes] = await Promise.all([
        fetchNewOrders(user.clientId, "NORMAL"),
        fetchNewOrders(user.clientId, "SUPERCOIN"),
        fetchNewOrders(user.clientId, "GCC_QUOTE").catch(() => null),
      ]);
      if (!state.active) return;
      const sortFn = (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      const cashOrdersData = cashRes?.orders || cashRes?.data?.orders || [];
      const gccOrdersData = gccRes?.orders || gccRes?.data?.orders || [];
      const superCoinOrdersData = scRes?.orders || scRes?.data?.orders || [];
      const combinedCash = new Map<string, any>();
      for (const response of [cashOrdersData, gccOrdersData]) {
        if (Array.isArray(response)) {
          response.forEach((order) => combinedCash.set(order.order_id || order.order_number, order));
        }
      }
      setCashOrders([...combinedCash.values()].map(mapOrder).sort(sortFn));
      setSuperCoinOrders((Array.isArray(superCoinOrdersData) ? superCoinOrdersData : []).map(mapOrder).sort(sortFn));
    } catch { if (state.active && !quiet) { setError(true); setCashOrders([]); setSuperCoinOrders([]); } }
    finally {
      state.inFlight = false;
      if (state.active && !quiet) setLoading(false);
    }
  }, [user?.clientId]);

  useEffect(() => { if (isAuthenticated) fetchOrders(); }, [isAuthenticated, fetchOrders]);

  // After a card is revealed, reload quietly so its PIN (hidden in the list
  // that was loaded before the reveal) shows up without a manual refresh.
  useEffect(() => {
    const onRevealed = () => { if (isAuthenticated) fetchOrders(true); };
    window.addEventListener("gift360:voucher-revealed", onRevealed);
    return () => window.removeEventListener("gift360:voucher-revealed", onRevealed);
  }, [isAuthenticated, fetchOrders]);

  // Check if we just came from payment — auto-expand latest paid order
  useEffect(() => {
    const allOrders = [...cashOrders, ...superCoinOrders];
    if (!allOrders.length) return;
    const justPaid = sessionStorage.getItem('justReturnedFromPayment');
    if (justPaid) {
      sessionStorage.removeItem('justReturnedFromPayment');
      const latest = allOrders.find(o => o.status?.toUpperCase() === "PAID");
      if (latest) setExpandedId(latest.order_id || latest.order_number);
    }
  }, [cashOrders, superCoinOrders]);

  const hasPendingGcc = cashOrders.some(order => gccIssuanceState(order) === "GCC_PROCESSING");
  useEffect(() => {
    if (!isAuthenticated || !hasPendingGcc) return;
    const timer = window.setInterval(() => fetchOrders(true), 30_000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, hasPendingGcc, fetchOrders]);

  const redeemedIds = new Set(redeemed.map((r: any) => r.id || r.orderNumber));

  const handleRedeemed = (order: any, vouchers: VoucherView[]) => {
    const item = order.items?.[0];
    const meta = item?.meta || {};
    const entry = {
      id: order.order_id || order.order_number,
      orderNumber: order.order_number,
      brandName: meta.brand_name || "Voucher",
      amount: order.total_amount,
      image: getImageUrl(meta),
      vouchers,
      redeemedAt: new Date().toISOString(),
    };
    const isGcc = gccIssuanceState(order) === "COMPLETE";
    const recorded = isGcc ? { ...entry, isGcc: true, vouchers: [] } : entry;
    const updated = [recorded, ...redeemed];
    setRedeemed(updated);
    if (isGcc && gccRedeemedKey) {
      localStorage.setItem(gccRedeemedKey, JSON.stringify(updated.filter(item => item.isGcc)));
    } else if (!isGcc) {
      localStorage.setItem(REDEEMED_KEY, JSON.stringify(updated.filter(item => !item.isGcc)));
    }
    setSuccessOrder(entry);
  };

  // Split current tab's orders into buckets.
  // Vouchers tab : PAID orders that have an issued voucher (and not redeemed).
  // Pending tab  : PAID orders whose voucher has NOT been issued yet.
  const allOrders = [...cashOrders, ...superCoinOrders];

  const pendingOrders = allOrders.filter(o =>
    o.status?.toUpperCase() === "PAID" && !hasIssuedVoucher(o)
  );

  const vouchersPaidOrders = orderTab === "vouchers"
    ? (voucherSubTab === "cash" ? cashOrders : superCoinOrders).filter(o =>
        o.status?.toUpperCase() === "PAID" &&
        hasIssuedVoucher(o) &&
        !redeemedIds.has(o.order_id) &&
        !redeemedIds.has(o.order_number)
      )
    : [];

  const cashPaidCount = cashOrders.filter(o => o.status?.toUpperCase() === "PAID" && hasIssuedVoucher(o) && !redeemedIds.has(o.order_id) && !redeemedIds.has(o.order_number)).length;
  const scPaidCount = superCoinOrders.filter(o => o.status?.toUpperCase() === "PAID" && hasIssuedVoucher(o) && !redeemedIds.has(o.order_id) && !redeemedIds.has(o.order_number)).length;

  const orderTabs: { id: OrderTab; label: string; Icon: any }[] = [
    { id: "vouchers", label: "Vouchers", Icon: Tag },
    { id: "pending", label: "Pending", Icon: Clock },
    { id: "redeemed", label: "Redeemed", Icon: CheckCircle },
  ];

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-hero-aurora">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4 relative overflow-hidden">
          <FloatingCoins count={6} />
          <div className="relative text-center py-16">
            <div className="w-20 h-20 rounded-3xl bg-blackcard card-edge flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="h-10 w-10 text-amber-300" />
            </div>
            <h2 className="text-xl font-extrabold mb-2 text-gold-gradient">Please Login</h2>
            <p className="text-white/65 text-sm font-medium mb-6">Login to view your vouchers</p>
            <Link href="/login">
              <Button className="rounded-2xl font-bold px-8 h-12 bg-gold-gradient text-amber-950 hover:opacity-90">Sign In</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <PageBackdrop page="orders" />
      <Header />
      <main className="flex-1 pb-24 md:pb-0 relative z-10">
        <FloatingCoins count={6} />
        {/* Aurora header */}
        <div className="relative py-4 px-4 sm:px-6 lg:px-10">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <button
                onClick={() => setLocation("/")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#1a1a1a] shadow-sm transition-all hover:bg-white/90"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </button>
              <button onClick={fetchOrders}
                className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors"
                style={{ background: "white", boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.08)" }}>
                <RefreshCw size={14} className={`${loading ? "g-spin" : ""}`} style={{ color: "#7b5cff" }} />
              </button>
            </div>
            <div className="mb-3">
              <p style={{ color: "#888888", fontSize: "10px", fontWeight: "500", letterSpacing: "0.1em", textTransform: "uppercase" }}>Your wallet</p>
              <h1 style={{ fontSize: "20px", fontWeight: "800", color: "#1a1a1a" }}>My Vouchers</h1>
            </div>
            {/* 3 equal tabs - pill style */}
            <div className="flex rounded-full bg-white p-1 mx-2" style={{ border: "1px solid #F0F0F0" }}>
              {orderTabs.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setOrderTab(id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 h-10 rounded-full font-semibold text-[12px] transition-all ${
                    orderTab === id ? "text-white shadow-sm" : "text-[#6B7280]"
                  }`}
                  style={
                    orderTab === id
                      ? { background: "linear-gradient(90deg, #7B61FF, #5B3FFF)" }
                      : { background: "transparent" }
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-3xl mx-auto px-2 sm:px-6 py-6">
          {loading && (
            <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-24 g-skeleton rounded-3xl" />)}</div>
          )}
          {!loading && error && (
            <div className="text-center py-16">
              <XCircle className="h-12 w-12 mx-auto text-red-400 mb-3" />
              <p className="font-bold mb-1">Failed to load</p>
              <p className="text-sm mb-4" style={{ color: "#888888" }}>Could not fetch your orders</p>
              <Button onClick={fetchOrders} className="rounded-2xl font-bold">Retry</Button>
            </div>
          )}

          {/* ── Vouchers Tab ── */}
          {!loading && !error && orderTab === "vouchers" && (
            <>
              {/* Sub-tabs: Cash / SuperCoin */}
              <div className="flex gap-2 mb-4">
                {(["cash", "supercoin"] as VoucherSubTab[]).map(sub => {
                  const subCount = sub === "cash" ? cashPaidCount : scPaidCount;
                  return (
                    <button
                      key={sub}
                      onClick={() => setVoucherSubTab(sub)}
                      className={`flex items-center gap-1.5 h-9 px-4 rounded-full text-[12px] font-semibold transition-all ${
                        voucherSubTab === sub ? "text-white shadow-sm" : "text-[#6B7280] bg-white"
                      }`}
                      style={
                        voucherSubTab === sub
                          ? { background: "linear-gradient(90deg, #7B61FF, #5B3FFF)" }
                          : { border: "1px solid #F0F0F0" }
                      }
                    >
                      {sub === "cash" ? <CreditCard className="w-3.5 h-3.5" /> : <img loading="lazy" decoding="async" src={superCoinIcon} alt="" className="w-4 h-4" />}
                      <span>{sub === "cash" ? "Cash Orders" : "SuperCoins Orders"}</span>
                      {subCount > 0 && (
                        <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-white/20 text-[11px] px-1">
                          {subCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {vouchersPaidOrders.length === 0 ? (
                <EmptyState icon={Tag} title="No Vouchers Yet"
                  subtitle="Your purchased vouchers will appear here after payment"
                  action={<Link href="/brands"><Button className="rounded-2xl h-12 px-8 font-bold shadow-g-primary">Browse Brands</Button></Link>} />
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {vouchersPaidOrders.map(order => {
                    const id = order.order_id || order.order_number;
                    return (
                      <div key={id} className={`flex flex-col ${expandedId === id ? "col-span-3" : ""}`}>
                        {voucherSubTab === "supercoin" ? (
                          <SuperCoinVoucherCard order={order}
                            expanded={expandedId === id}
                            onToggle={() => setExpandedId(prev => prev === id ? null : id)}
                            onRedeemed={handleRedeemed}
                            clientId={user?.clientId ?? ""} />
                        ) : (
                          <VoucherCard order={order}
                            expanded={expandedId === id}
                            onToggle={() => setExpandedId(prev => prev === id ? null : id)}
                            onRedeemed={handleRedeemed}
                            clientId={user?.clientId ?? ""} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Pending Tab ── */}
          {!loading && !error && orderTab === "pending" && (
            <>
              {pendingOrders.length === 0 ? (
                <EmptyState icon={Clock} title="No Pending Orders"
                  subtitle="Paid orders whose vouchers haven't been issued yet will appear here" />
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {pendingOrders.map(order => {
                    const id = order.order_id || order.order_number;
                    const isSuperCoin = superCoinOrders.some(o => (o.order_id || o.order_number) === id);
                    return (
                      <div key={id} className={`flex flex-col ${expandedId === id ? "col-span-3" : ""}`}>
                        {isSuperCoin ? (
                          <SuperCoinVoucherCard order={order}
                            expanded={expandedId === id}
                            onToggle={() => setExpandedId(prev => prev === id ? null : id)}
                            onRedeemed={handleRedeemed}
                            clientId={user?.clientId ?? ""} />
                        ) : (
                          <VoucherCard order={order}
                            expanded={expandedId === id}
                            onToggle={() => setExpandedId(prev => prev === id ? null : id)}
                            onRedeemed={handleRedeemed}
                            clientId={user?.clientId ?? ""} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Redeemed Tab ── */}
          {!loading && !error && orderTab === "redeemed" && (
            <>
              {redeemed.length === 0 ? (
                <EmptyState icon={CheckCircle} title="No Redeemed Vouchers"
                  subtitle="Vouchers you've redeemed will appear here" />
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {redeemed.map((entry: any) => (
                    <div key={entry.id} className={`flex flex-col ${expandedId === entry.id ? "col-span-3" : ""}`}>
                      <RedeemedVoucherCard entry={entry}
                        expanded={expandedId === entry.id}
                        onToggle={() => setExpandedId(prev => prev === entry.id ? null : entry.id)} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {successOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "rgba(0,0,0,0.72)" }}>
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className="absolute rounded-full"
                  style={{
                    left: `${12 + (i * 6) % 72}%`,
                    top: `${18 + (i * 11) % 56}%`,
                    width: `${4 + (i % 3)}px`,
                    height: `${4 + (i % 3)}px`,
                    background: ["#ff8aa0", "#7b5cff", "#f59e0b", "#22c55e", "#38bdf8"][i % 5],
                    animation: `g-float-up 1.6s ease-out ${i * 0.05}s infinite`,
                  }}
                />
              ))}
            </div>

            <div className="relative w-full max-w-[360px] rounded-[28px] bg-white shadow-2xl overflow-hidden" style={{ minHeight: 560 }}>
              <div className="px-6 pt-6 pb-4 text-center">
                <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full" style={{ background: "linear-gradient(180deg, #ecfeff 0%, #dcfce7 100%)" }}>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: "linear-gradient(180deg, #7b5cff 0%, #5a4bff 100%)" }}>
                    <CheckCircle2 size={34} className="text-white" />
                  </div>
                </div>
                <h2 className="text-2xl font-extrabold" style={{ color: "#1a1a1a" }}>Voucher Redeemed</h2>
                <p className="mt-2 text-sm font-medium" style={{ color: "#888888" }}>Successfully</p>
              </div>

              <div className="flex justify-center px-6 py-2">
                <div className="h-[280px] w-full rounded-[32px] bg-gradient-to-b from-white to-[#f7f3ff] border border-[#ece7ff] shadow-inner flex flex-col items-center justify-center text-center px-5">
                  <div className="mb-4 h-16 w-16 rounded-2xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(123, 92, 255, 0.16), rgba(255, 138, 160, 0.16))" }}>
                    <BookOpen size={28} style={{ color: "#7b5cff" }} />
                  </div>
                  <p className="text-lg font-extrabold" style={{ color: "#1a1a1a" }}>{successOrder.brandName}</p>
                  <p className="mt-2 text-sm font-medium" style={{ color: "#888888" }}>Tap below to open the redeemed voucher details.</p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-4">
                <Button
                  className="w-full h-12 rounded-2xl font-bold"
                  style={{ background: "linear-gradient(90deg, #7b5cff, #5a4bff)", color: "white", border: "none" }}
                  onClick={() => {
                    setOrderTab("vouchers");
                    setVoucherSubTab("supercoin");
                    setExpandedId(null);
                    setSuccessOrder(null);
                  }}
                >
                  View Voucher
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
