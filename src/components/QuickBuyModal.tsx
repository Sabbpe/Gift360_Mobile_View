import { useState, useEffect, useRef } from "react";
import { X, Plus, Minus, ShoppingCart, ChevronDown, Loader2 } from "lucide-react";
import type { Brand } from "@/types/brand";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/use-toast";
import { useBrandDetails } from "@/hooks/useBrandDetails";
import PayUsingSheet from "@/components/PayUsingSheet";
import { inlineCardCheckoutUrl } from "@/components/InlineCardCheckout";
import PayUsingField, { payMethodSubtext } from "@/components/PayUsingField";
import { easebuzzPaymentModes } from "@/lib/paymentModes";
import { useAuthContext } from "@/contexts/AuthContext";
import { useCreateOrder } from "@/hooks/useCreateOrder";
import { useBackendPaymentInitiation } from "@/hooks/useBackendPaymentInitiation";
import { useValidateOrder } from "@/hooks/useValidateOrder";
import {
  computeMethodFee,
  computePayableWithFee,
  computePlatformFeeGstSplit,
  usePaymentMethodFees,
} from "@/hooks/usePaymentMethodFees";
import { useLocation } from "wouter";
import { openHostedCheckout, defaultCheckoutHandlers } from "@/lib/checkoutRedirect";
import { CONVERT_COINS_PATH, isScOnlyBrand } from "@/lib/scOnlyBrands";


import { useHideSupportFab } from "@/hooks/useHideSupportFab";
const MAX_QUANTITY_PER_ITEM = 3;

interface QuickBuyModalProps {
  brand: Brand;
  isOpen: boolean;
  onClose: () => void;
  brandImage: string;
}

export default function QuickBuyModal({
  brand,
  isOpen,
  onClose,
  brandImage,
}: QuickBuyModalProps) {
  useHideSupportFab(isOpen);
  const [amount, setAmount] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const lastClickTime = useRef<number>(0);

  const { user } = useAuthContext();
  const { addToCart } = useCart(user?.clientId);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  // SC_ONLY brands are never bought with cash, even if a caller opens this
  // modal directly. Route them to the existing Convert Coins flow.
  useEffect(() => {
    if (!isOpen || !brand?.BrandId) return;
    let cancelled = false;
    void isScOnlyBrand(brand.BrandId, true).then((scOnly) => {
      if (cancelled || !scOnly) return;
      onClose();
      navigate(CONVERT_COINS_PATH);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, brand?.BrandId, onClose, navigate]);
const createOrderMutation = useCreateOrder();
const backendPaymentMutation = useBackendPaymentInitiation();
// Juspay UPI-intent gateway (new); the Easebuzz path stays as-is.
const [payUsingOrder, setPayUsingOrder] = useState<string | null>(null);
const { methods: paymentMethods, loaded: paymentMethodsLoaded } = usePaymentMethodFees();
const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("UPI");
const activePaymentMethod = paymentMethods.find((m) => m.code === selectedPaymentMethod) ?? paymentMethods[0];
const paymentMethodCode = paymentMethodsLoaded && paymentMethods.length > 0 ? activePaymentMethod?.code : undefined;
const validateOrderMutation = useValidateOrder();

const { data: brandDetails, isLoading } = useBrandDetails(brand.BrandId, {
  enabled: isOpen, // âœ… Only fetch when modal is open
});

const minPrice = brandDetails?.minPrice || 0;
const maxPrice = brandDetails?.maxPrice || 0;
const isFixedType = brandDetails?.BrandType?.toLowerCase() === "fixed";
const isVariableType = brandDetails?.BrandType?.toLowerCase() === "variable";

  // Initialize amount for fixed type
  useEffect(() => {
if (isFixedType && brandDetails?.DenominationList?.length > 0) {
  setAmount(brandDetails.DenominationList[0].toString());
}
  }, [isFixedType, brandDetails?.DenominationList]);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setAmount(v);
    if (!v) return setError("");

    const num = Number(v);
    if (isNaN(num)) return setError("Enter a valid number");
    if (num < minPrice) return setError(`Minimum amount is ₹${minPrice}`);
    if (num > maxPrice) return setError(`Maximum amount is ₹${maxPrice}`);
    setError("");
  };

  const handleDropdownChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setAmount(e.target.value);
    setError("");
  };

  const isValidAmount = () => {
    if (!amount) return false;
    if (isFixedType) {
      return brandDetails?.DenominationList?.includes(Number(amount));
    }
    if (isVariableType) {
      return !error && Number(amount) >= minPrice && Number(amount) <= maxPrice;
    }
    return false;
  };

  const quickBuyCashAmount = Number(amount) * quantity;
  const quickBuyFee = activePaymentMethod
    ? computeMethodFee(activePaymentMethod, quickBuyCashAmount)
    : null;
  const quickBuyGst = computePlatformFeeGstSplit(quickBuyFee ?? 0);
  const quickBuyPayable = quickBuyFee == null
    ? null
    : computePayableWithFee(quickBuyCashAmount, quickBuyFee);

  const handleAddToCart = () => {
    if (!isValidAmount()) {
      toast({
        title: "Invalid amount",
        description: isVariableType
          ? `Enter an amount between ₹${minPrice} and ₹${maxPrice}`
          : "Select a valid denomination to continue.",
        variant: "destructive",
      });
      return;
    }

    const now = Date.now();
    if (now - lastClickTime.current < 800) return;
    lastClickTime.current = now;

    addToCart({
      brandId: brand.BrandId,
      brandName: brand.BrandName,
      quantity: quantity,
      unitValue: Number(amount),
      image: brandImage,
    });

    toast({
      title: user?.clientId ? "Added to Cart" : "Added to Cart (Guest)",
      description: user?.clientId
        ? `${quantity}x ${brand.BrandName} voucher(s) of ₹${amount} each added to cart`
        : `${quantity}x ${brand.BrandName} voucher(s) saved. Login to checkout.`,
    });

    setQuantity(1);
    if (isVariableType) {
      setAmount("");
    }
  };

const handlePayNow = async (choice: "EASEBUZZ" | "CHOOSE" = "EASEBUZZ") => {
  if (!isValidAmount()) {
    toast({
      title: "Invalid amount",
      description: isVariableType
        ? `Enter an amount between ₹${minPrice} and ₹${maxPrice}`
        : "Select a valid denomination to continue.",
      variant: "destructive",
    });
    return;
  }

  if (isProcessing) {
    return;
  }

  // Check if cart has items
//   if (cart && cart.items && cart.items.length > 0) {
//     toast({
//       title: "Cart Not Empty",
//       description: "Please empty your cart before making a quick purchase.",
//       variant: "destructive",
//     });
//     return;
//   }

  if (!user?.clientId) {
    toast({
      title: "Error",
      description: "User client ID not found. Please login again.",
      variant: "destructive",
    });
    return;
  }

  // Generate orderNumber exactly like useCart does
  const today = new Date();
  const yymmdd =
    today.getFullYear().toString().slice(-2) +
    String(today.getMonth() + 1).padStart(2, "0") +
    String(today.getDate()).padStart(2, "0");
  const uuid = window.crypto.randomUUID();
  const orderNumber = "ORD" + yymmdd + uuid.replace(/-/g, "").slice(0, 12).toUpperCase();

  const totalAmount = Number(amount) * quantity;

  // Create order request with ALL required fields
// Create order request with ALL required fields
const orderRequest = {
  order: {
    clientId: user.clientId,
    orderNumber: orderNumber,
    totalAmount: totalAmount,
    currency: "INR",
    status: "PENDING",
    walletUsed: false,     // âœ… ADD THIS
    walletAmount: 0.0,     // âœ… ADD THIS
  },
  items: [
    {
      brandId: brand.BrandId,
      quantity: quantity,
      unitValue: Number(amount),
      lineTotal: totalAmount,
      meta: "{}",
    },
  ],
};


  console.log("Creating quick buy order:", orderRequest);

  // Step 1: Create order in database
  createOrderMutation.mutate(orderRequest, {
    onSuccess: (orderResponse) => {
      console.log("Order created successfully:", orderResponse);
      // Use the backend-confirmed order number for validation and payment.
      const confirmedOrderNumber = orderResponse.orderNumber || orderNumber;
      validateOrder(confirmedOrderNumber, totalAmount, choice);
    },
    onError: (error: any) => {
      console.error("Order creation error:", error);
      console.error("Error response:", error.response?.data);
      
      let errorMessage = "Failed to create order. Please try again.";
      
      if (error && typeof error === "object") {
        if ("response" in error && error.response && typeof error.response === "object") {
          if ("data" in error.response && error.response.data && typeof error.response.data === "object") {
            if ("message" in error.response.data && typeof error.response.data.message === "string") {
              errorMessage = error.response.data.message;
            } else if (typeof error.response.data === "string") {
              errorMessage = error.response.data;
            }
          }
        } else if ("message" in error && typeof error.message === "string") {
          errorMessage = error.message;
        }
      }

      toast({
        title: "Order creation failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });
};


const validateOrder = (orderNumber: string, totalAmount: number, choice: "EASEBUZZ" | "CHOOSE" = "EASEBUZZ") => {
  console.log("Validating order:", orderNumber);
  validateOrderMutation.mutate(
    {
      orderNumber: orderNumber,
      cartTotal: totalAmount,
      walletAmount: 0,
      walletUsed: false,
    },
    {
      onSuccess: (validationResponse) => {
        console.log("Validation response:", validationResponse);
        if (!validationResponse.valid) {
          toast({
            title: "Validation Failed",
            description: validationResponse.message,
            variant: "destructive",
          });
          return;
        }
        console.log("Payment required. Amount:", validationResponse.amountToPay);
        // Cash orders open the embedded hosted checkout; fall back to the
        // in-app flow if the token or loader is unavailable.
        if (choice === "CHOOSE") {
          void openHostedCheckout(orderNumber, defaultCheckoutHandlers(toast)).then((opened) => {
            if (!opened) setPayUsingOrder(orderNumber);
          });
          return;
        }
        void openHostedCheckout(orderNumber, defaultCheckoutHandlers(toast)).then((opened) => {
          if (!opened) initiateBackendPaymentNow(orderNumber);
        });
      },
      onError: (error: any) => {
        console.error("Validation error:", error);
        toast({
          title: "Validation Failed",
          description: error.message || "Failed to validate order. Please try again.",
          variant: "destructive",
        });
      },
    }
  );
};

const initiateBackendPaymentNow = (orderNumber: string, methodCode?: string, inline?: (url: URL | null, hostedUrl?: string) => void) => {
  backendPaymentMutation.mutate(
    {
      orderNumber,
      paymentMethod: methodCode ?? paymentMethodCode,
      // UPI is handled by Juspay; never offer it on the Easebuzz checkout.
      paymentModes:
        paymentMethods.length > 0 ? easebuzzPaymentModes(paymentMethods) : undefined,
    },
    {
    onSuccess: (response) => {
      const isSuccess = response.status === 1 || response.status === true;
      const paymentUrl =
        response.payment_url ||
        response.paymentUrl ||
        response.data;

      if (!isSuccess || !paymentUrl) {
        inline?.(null);
        toast({
          title: "Payment initiation failed",
          description:
            response.message || "Unable to initiate payment. Please try again.",
          variant: "destructive",
        });
        return;
      }

      if (inline) {
        inline(inlineCardCheckoutUrl(paymentUrl), paymentUrl);
        return;
      }
      window.location.href = paymentUrl;
      onClose();
    },
    onError: (error: any) => {
      inline?.(null);
      console.error("Payment initiation error:", error);
      toast({
        title: "Payment failed",
        description: "Failed to initiate payment. Please try again.",
        variant: "destructive",
      });
    },
  });
};

const isProcessing =
  createOrderMutation.isPending ||
  validateOrderMutation.isPending ||
  backendPaymentMutation.isPending;


  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md pointer-events-auto transform transition-all"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <img loading="lazy" decoding="async"
                src={brandImage}
                alt={brand.BrandName}
                className="w-12 h-12 object-contain rounded-lg bg-muted/30"
              />
              <div>
                <h3 className="font-bold text-lg">{brand.BrandName}</h3>
                <p className="text-xs text-muted-foreground">Quick Buy</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-full transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-6 space-y-4">
            {isLoading ? (
  <div className="py-12 flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
) : (
  <>

            {/* Select Amount */}
            {isFixedType && (
              <div>
                <label className="text-sm font-semibold mb-2 block">
                  Select Amount
                </label>
                <div className="relative">
                  <select
                    value={amount}
                    onChange={handleDropdownChange}
                    className="w-full h-12 pl-4 pr-10 text-base border border-border rounded-lg outline-none transition-all bg-background appearance-none cursor-pointer focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    {brandDetails?.DenominationList && brandDetails?.DenominationList.length > 0 ? (
                      brandDetails?.DenominationList.map((denomination, index) => (
                        <option key={`${denomination}-${index}`} value={denomination}>
                          ₹{denomination.toLocaleString()}
                        </option>
                      ))
                    ) : (
                      <option value="">No denominations available</option>
                    )}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            )}

            {isVariableType && (
              <div>
                <label className="text-sm font-semibold mb-2 block">
                  Enter Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    ₹
                  </span>
                  <input
                    type="number"
                    value={amount}
                    onChange={handleAmountChange}
                    placeholder={`${minPrice} - ${maxPrice}`}
                    className={`w-full h-12 pl-7 pr-4 text-base border rounded-lg outline-none transition-all bg-background ${
                      error
                        ? "border-red-500 focus:ring-2 focus:ring-red-500/20"
                        : isValidAmount()
                        ? "border-green-500 focus:ring-2 focus:ring-green-500/20"
                        : "border-border focus:border-primary focus:ring-2 focus:ring-primary/20"
                    }`}
                  />
                </div>
                {error && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {error}
                  </p>
                )}
              </div>
            )}

            {/* Quantity */}
            <div>
              <label className="text-sm font-semibold mb-2 flex items-center gap-2">
                Quantity
                {brand?.Discount && Number(brand.Discount) > 0 && (
                  <span className="ml-auto flex items-center gap-1 bg-purple-600 text-white px-2 py-1 rounded-md text-xs font-bold">
                    â­ {Number(brand.Discount).toFixed(1)}% Cashback
                  </span>
                )}
              </label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-12 h-12 rounded-lg border border-border bg-background hover:bg-accent transition-colors flex items-center justify-center"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  max={MAX_QUANTITY_PER_ITEM}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.min(MAX_QUANTITY_PER_ITEM, Math.max(1, Number(e.target.value) || 1)))}
                  className="w-20 h-12 rounded-lg border border-border text-center font-semibold text-base bg-background"
                />
                <button
                  onClick={() => setQuantity(Math.min(MAX_QUANTITY_PER_ITEM, quantity + 1))}
                  disabled={quantity >= MAX_QUANTITY_PER_ITEM}
                  className="w-12 h-12 rounded-lg border border-border bg-background hover:bg-accent transition-colors flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {quantity >= MAX_QUANTITY_PER_ITEM && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Maximum {MAX_QUANTITY_PER_ITEM} of the same gift card per order.
                </p>
              )}
            </div>

            {/* Total Amount */}
            {isValidAmount() && (
              <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Voucher amount</span>
                  <span className="text-sm font-semibold text-primary">
                    ₹{quickBuyCashAmount.toFixed(2)}
                  </span>
                </div>
                {quickBuyFee != null && activePaymentMethod && (
                  <>
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Estimated breakdown for {activePaymentMethod.label}
                    </p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Platform fee</span>
                      <span className="font-medium tabular-nums">₹{quickBuyFee.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">CGST @9% on platform fee</span>
                      <span className="font-medium tabular-nums">₹{quickBuyGst.cgst.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">SGST @9% on platform fee</span>
                      <span className="font-medium tabular-nums">₹{quickBuyGst.sgst.toFixed(2)}</span>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between border-t border-primary/20 pt-2">
                  <span className="text-sm font-semibold text-muted-foreground">
                    {quickBuyPayable == null ? "Total Amount" : "Estimated total payable"}
                  </span>
                  <span className="text-xl font-bold text-primary">
                    ₹{(quickBuyPayable ?? quickBuyCashAmount).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            </>
)}

          </div>

{/* Footer */}
<div className="p-4 sm:p-6 border-t border-border">
  <button
    onClick={handleAddToCart}
    className={`w-full h-12 rounded-lg text-base font-bold flex items-center justify-center gap-2 transition-all border-2 ${
      isValidAmount()
        ? "border-primary text-primary hover:bg-primary/10"
        : "border-muted text-muted-foreground opacity-60 hover:bg-muted/40"
    }`}
  >
    <ShoppingCart className="h-5 w-5" />
    Add to Cart
  </button>
  <PayUsingField
    label={activePaymentMethod?.label ?? "UPI"}
    subtext={payMethodSubtext(activePaymentMethod?.code)}
    amountLabel={isValidAmount() ? `Pay ₹${(quickBuyPayable ?? quickBuyCashAmount).toFixed(2)}` : "Pay Now"}
    onClick={() => handlePayNow("CHOOSE")}
    disabled={isProcessing || !isValidAmount()}
    loading={isProcessing}
    className="mt-3"
  />
</div>

        </div>
      </div>

      <PayUsingSheet
        open={!!payUsingOrder}
        orderNumber={payUsingOrder ?? ""}
        cashAmount={Number(amount) * quantity}
        methods={paymentMethods}
        amountLabel={`₹${(Number(amount) * quantity).toFixed(2)}`}
        onClose={() => setPayUsingOrder(null)}
        onLeavePending={() => {
          setPayUsingOrder(null);
          window.location.assign("/orders");
        }}
        onPaid={() => {
          setPayUsingOrder(null);
          window.location.assign("/orders");
        }}
        onCardMethod={(code, inline) => {
          const ref = payUsingOrder;
          if (!ref) return;
          setSelectedPaymentMethod(code);
          if (!inline) setPayUsingOrder(null);
          initiateBackendPaymentNow(ref, code, inline);
        }}
        showOtherMethods
      />
    </>
  );
}
