// hooks/useCart.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCart, addToCart, updateCartQuantity, removeFromCart, clearCart, mergeCart } from "@/api/cartApi";
import type { Cart, AddToCartRequest, OrderRequest } from "@/types/cart";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { trackEvent } from "@/lib/analytics";
import { CONVERT_COINS_PATH, isScOnlyBrand } from "@/lib/scOnlyBrands";

// LocalStorage cart key
const GUEST_CART_KEY = "guestCart";

// Helper functions for localStorage cart
const getGuestCart = (): AddToCartRequest[] => {
  try {
    const stored = localStorage.getItem(GUEST_CART_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to get guest cart", e);
    return [];
  }
};

const saveGuestCart = (items: AddToCartRequest[]) => {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch (e) {
    console.error("Failed to save guest cart", e);
  }
};

const clearGuestCart = () => {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch (e) {
    console.error("Failed to clear guest cart", e);
  }
};

export const useCart = (clientId: string | undefined) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, navigate] = useLocation();


  // Get cart
const { data: cart, isLoading, isError, refetch } = useQuery({
  queryKey: ["cart", clientId],
  queryFn: () => getCart(clientId!),
  refetchOnMount: true,
  refetchOnWindowFocus: "always",
  enabled: !!clientId,
  staleTime: 30 * 1000,
  placeholderData: () => {
    // Show guest cart items immediately while fetching backend cart
    if (!clientId) return undefined;
    
    const guestCart = getGuestCart();
    if (guestCart.length === 0) return undefined;
    
    const mergeFlag = `cart_merged_${clientId}`;
    if (localStorage.getItem(mergeFlag)) return undefined; // Already merged
    
    // Create placeholder cart with guest items
    const guestItems = guestCart.map((item, index) => ({
      itemId: `guest-${Date.now()}-${index}`,
      brandId: item.brandId,
      brandName: item.brandName,
      quantity: item.quantity,
      unitValue: item.unitValue,
      lineTotal: item.quantity * item.unitValue,
      image: item.image,
    }));
    
    return {
      clientId: clientId!,
      items: guestItems,
      totalAmount: guestItems.reduce((sum, item) => sum + item.lineTotal, 0),
      totalItems: guestItems.reduce((sum, item) => sum + item.quantity, 0),
      currency: "INR"
    };
  }
});


  // ✅ BACKEND-DRIVEN ADD - UI updates only after the backend responds
  const addMutation = useMutation({
    mutationFn: (item: AddToCartRequest) => {
      // If not logged in, save to localStorage
      if (!clientId) {
        const guestCart = getGuestCart();
        const existingIndex = guestCart.findIndex(
          (i) => i.brandId === item.brandId && i.unitValue === item.unitValue
        );
        
        if (existingIndex > -1) {
          guestCart[existingIndex].quantity += item.quantity;
        } else {
          guestCart.push(item);
        }
        
        saveGuestCart(guestCart);
        return Promise.resolve({ items: [], totalAmount: 0, totalItems: 0, clientId: "", currency: "INR" } as Cart);
      }
      
      return addToCart(clientId!, item);
    },
    onSuccess: (data, item) => {
      if (clientId) {
        queryClient.setQueryData(["cart", clientId], data);
      }
      // GA4 add_to_cart -- centralized here so it fires exactly once per real
      // add, regardless of which UI entry point (QuickBuyModal, BrandBuySheet,
      // BrandDetailsPage) triggered it, and only on genuine success.
      trackEvent("add_to_cart", {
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
    },
    onError: () => {
      toast({ title: "Failed to add to cart", variant: "destructive" });
    },
  });


  // ✅ OPTIMISTIC UPDATE QUANTITY - Changed to use itemId
  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      updateCartQuantity(clientId!, itemId, { quantity }),
    onMutate: async ({ itemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: ["cart", clientId] });
      const previousCart = queryClient.getQueryData<Cart>(["cart", clientId]);

      if (previousCart) {
        const updatedItems = previousCart.items.map((item) => {
          if (item.itemId === itemId) {
            return {
              ...item,
              quantity,
              lineTotal: quantity * item.unitValue,
            };
          }
          return item;
        });

        const newTotal = updatedItems.reduce((sum, item) => sum + item.lineTotal, 0);

        queryClient.setQueryData<Cart>(["cart", clientId], {
          ...previousCart,
          items: updatedItems,
          totalAmount: newTotal,
          totalItems: updatedItems.reduce((sum, item) => sum + item.quantity, 0),
        });
      }

      return { previousCart };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["cart", clientId], data);
    },
    onError: (_error, _variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(["cart", clientId], context.previousCart);
      }
      toast({ title: "Failed to update quantity", variant: "destructive" });
    },
  });

  // ✅ OPTIMISTIC REMOVE - Changed to use itemId
  const removeMutation = useMutation({
    mutationFn: (itemId: string) => removeFromCart(clientId!, itemId),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: ["cart", clientId] });
      const previousCart = queryClient.getQueryData<Cart>(["cart", clientId]);

      if (previousCart) {
        const updatedItems = previousCart.items.filter((item) => item.itemId !== itemId);
        const newTotal = updatedItems.reduce((sum, item) => sum + item.lineTotal, 0);

        queryClient.setQueryData<Cart>(["cart", clientId], {
          ...previousCart,
          items: updatedItems,
          totalAmount: newTotal,
          totalItems: updatedItems.reduce((sum, item) => sum + item.quantity, 0),
        });
      }

      return { previousCart };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["cart", clientId], data);
    },
    onError: (_error, _variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(["cart", clientId], context.previousCart);
      }
      toast({ title: "Failed to remove item", variant: "destructive" });
    },
  });

  // ✅ OPTIMISTIC CLEAR
  const clearMutation = useMutation({
    mutationFn: () => clearCart(clientId!),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["cart", clientId] });
      const previousCart = queryClient.getQueryData<Cart>(["cart", clientId]);

      queryClient.setQueryData<Cart>(["cart", clientId], {
        clientId: clientId!,
        items: [],
        totalAmount: 0,
        currency: "INR",
        totalItems: 0,
      });

      return { previousCart };
    },
    onSuccess: () => {
      toast({ title: "Cart cleared" });
    },
    onError: (_error, _variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(["cart", clientId], context.previousCart);
      }
      toast({ title: "Failed to clear cart", variant: "destructive" });
    },
  });

// ✅ MERGE GUEST CART ON LOGIN - backend-driven
useEffect(() => {
  const mergeGuestCart = async () => {
    if (!clientId) return;
    
    const guestCart = getGuestCart();
    if (guestCart.length === 0) return;

    // Check if already merged using localStorage flag
    const mergeFlag = `cart_merged_${clientId}`;
    if (localStorage.getItem(mergeFlag)) {
      console.log("Already merged for this clientId");
      clearGuestCart();
      return;
    }

    console.log(`Starting merge of ${guestCart.length} guest cart items`);
    
    // Set flag IMMEDIATELY to prevent duplicate merges
    localStorage.setItem(mergeFlag, 'true');

    try {
      // Merge guest cart items with backend cart (backend is the source of truth)
      await mergeCart(clientId, guestCart);
      
      // Clear the guest cart only AFTER the backend confirms the merge
      clearGuestCart();
      
      // Refetch to get real data from backend (with proper itemIds)
      await refetch();
      
      toast({
        title: "Cart Updated",
        description: `${guestCart.length} item(s) added from your session`
      });
      
      console.log("Merge completed successfully");
    } catch (error) {
      console.error("Failed to merge guest cart", error);

      const httpStatus = (error as { response?: { status?: number } })?.response?.status;

      if (httpStatus === 400) {
        // Some items were invalid (e.g. forged amount). The valid ones were
        // already added by the backend before the invalid one failed, so
        // refetch to show the actual server cart.
        clearGuestCart();
        await refetch();
        toast({
          title: "Item removed",
          description: "An invalid item was removed from your cart.",
          variant: "destructive"
        });
      } else {
        // Transient failure — restore so the user can retry later.
        localStorage.removeItem(mergeFlag);
        saveGuestCart(guestCart);
        toast({
          title: "Cart Sync Failed",
          description: "Some items couldn't be added",
          variant: "destructive"
        });
      }
    }
  };

  mergeGuestCart();
}, [clientId]); // eslint-disable-line react-hooks/exhaustive-deps

  const generateOrderRequest = (): OrderRequest | null => {
    if (!clientId || !cart || cart.items.length === 0) {
      return null;
    }

    const today = new Date();
    const yymmdd =
      today.getFullYear().toString().slice(-2) +
      String(today.getMonth() + 1).padStart(2, "0") +
      String(today.getDate()).padStart(2, "0");

    const uuid = window.crypto.randomUUID();
    const orderNumber =
      "ORD" + yymmdd + uuid.replace(/-/g, "").slice(0, 12).toUpperCase();

    return {
      order: {
        clientId,
        orderNumber,
        totalAmount: cart.totalAmount,
        currency: "INR",
        status: "PENDING",
      },
      items: cart.items.map((item) => ({
        sourceCartItemId: item.itemId.startsWith("guest-") ? undefined : item.itemId,
        brandId: item.brandId,
        quantity: item.quantity,
        unitValue: item.unitValue,
        lineTotal: item.lineTotal,
        meta: JSON.stringify({
          brand_id: item.brandId,
          brand_name: item.brandName,
        }),
      })),
    } as OrderRequest;
  };

  // Regular Add to Cart entry points for SC_ONLY brands route to Convert Coins.
  // The split CTA inside SuperCoinsBrandModal uses the explicit bypass below
  // because share 1..99 is intentionally completed in the cart.
  const addToCartWithFlowCheck = (item: AddToCartRequest, options?: any) => {
    void isScOnlyBrand(item.brandId, true).then((scOnly) => {
      if (scOnly) {
        toast({
          title: "Use SuperCoins",
          description: "This voucher is purchased with SuperCoins.",
        });
        navigate(CONVERT_COINS_PATH);
        return;
      }
      addMutation.mutate(item, options);
    });
  };

  // The Convert Coins modal's explicit split action (share 1..99) intentionally
  // continues into the cart so the customer can pay the remainder in cash.
  // This is the only caller that should bypass the SC_ONLY cash-cart redirect.
  const addToCartFromSuperCoinModal = (item: AddToCartRequest, options?: any) => {
    addMutation.mutate(item, options);
  };

  return {
    cart,
    isLoading,
    isError,
    refetch,
    addToCart: addToCartWithFlowCheck,
    addToCartFromSuperCoinModal,
    updateQuantity: (itemId: string, quantity: number) =>
      updateMutation.mutate({ itemId, quantity }),
    removeFromCart: removeMutation.mutate,
    clearCart: clearMutation.mutate,
    generateOrderRequest,
    totalItems: clientId 
  ? (cart?.totalItems || 0) 
  : getGuestCart().reduce((sum, item) => sum + item.quantity, 0),
  };
};
