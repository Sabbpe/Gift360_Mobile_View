// hooks/useGifting.ts
import { useState } from "react";
import { scratchVoucher, giftVoucher } from "@/api/giftingApi";
import { useToast } from "@/hooks/use-toast";
import { useSendEmail } from "@/hooks/useSendEmail";
import { recordVoucherTerminalState } from "@/lib/voucherStateStore";
import type { GiftActionResponse, VoucherState, DeliveryChannel } from "@/types/order";

interface UseGiftingOptions {
  orderItemId:    string;
  itemId?:        string;
  clientId:       string;
  orderNumber:    string;
  brandName?:     string;
  voucherAmount?: string;
  /** Called after a successful terminal action so the parent can update its state. */
  onStateChange:  (orderItemId: string, newState: VoucherState) => void;
}

interface UseGiftingReturn {
  isScratchLoading: boolean;
  isGiftLoading:    boolean;
  confirmScratch:   () => Promise<void>;
  confirmGift: (args: {
    recipientEmail?:  string;
    recipientMobile?: string;
    deliveryChannel:  DeliveryChannel;
    personalMessage?: string;
    senderName?:      string;
    mediaUrl?:        string;
  }) => Promise<void>;
}

export function useGifting({
  orderItemId,
  itemId,
  clientId,
  orderNumber,
  brandName,
  voucherAmount,
  onStateChange,
}: UseGiftingOptions): UseGiftingReturn {
  const { toast }           = useToast();
  const { mutate: sendEmail } = useSendEmail();
  const [isScratchLoading, setIsScratchLoading] = useState(false);
  const [isGiftLoading,    setIsGiftLoading]    = useState(false);

  // Every confirmed terminal outcome (success OR 409-already-terminal) is
  // also persisted in localStorage so the voucher can never render as
  // PENDING again even when a later read misses the server flag (shared vs
  // per-card table flip - see voucherStateStore for the full story).
  const applyTerminal = (state: "SCRATCHED" | "GIFTED") => {
    recordVoucherTerminalState(orderItemId, itemId, state);
    onStateChange(orderItemId, state);
    // The orders list was loaded BEFORE this reveal, and the server hides the
    // number/PIN of cards that were not revealed at that moment. Ask the
    // orders page to reload quietly so the PIN appears right after the reveal.
    if (state === "SCRATCHED") {
      try { window.dispatchEvent(new Event("gift360:voucher-revealed")); } catch { /* ignore */ }
    }
  };

  const confirmScratch = async () => {
    setIsScratchLoading(true);
    try {
      const result: GiftActionResponse = await scratchVoucher({ clientId, orderItemId, itemId });
      applyTerminal("SCRATCHED");
      toast({
        title:       "Voucher revealed! 🎉",
        description: result.message,
      });
    } catch (err: any) {
      const status  = err?.response?.status;
      const message = err?.response?.data?.message ?? "Something went wrong. Please try again.";

      if (status === 409) {
        toast({
          title:       "Already used",
          description: message,
          variant:     "destructive",
        });
        // Use the backend's explicit errorCode rather than guessing from the
        // message text - both terminal-state messages historically contain
        // the word "gifted", which previously caused an already-SCRATCHED
        // card (re-tapped/retried) to be incorrectly displayed as "Gifted".
        const errorCode = err?.response?.data?.errorCode;
        applyTerminal(errorCode === "ALREADY_GIFTED" ? "GIFTED" : "SCRATCHED");
      } else {
        toast({
          title:       "Could not reveal voucher",
          description: message,
          variant:     "destructive",
        });
      }
    } finally {
      setIsScratchLoading(false);
    }
  };

  const confirmGift = async ({
    recipientEmail,
    recipientMobile,
    deliveryChannel,
    personalMessage,
    senderName,
    mediaUrl,
  }: {
    recipientEmail?:  string;
    recipientMobile?: string;
    deliveryChannel:  DeliveryChannel;
    personalMessage?: string;
    senderName?:      string;
    mediaUrl?:        string;
  }) => {
    setIsGiftLoading(true);
    try {
      const result: GiftActionResponse = await giftVoucher({
        clientId,
        orderItemId,
        itemId,
        recipientEmail,
        recipientMobile,
        deliveryChannel,
        personalMessage,
        senderName,
        mediaUrl,
      });
      applyTerminal("GIFTED");

      // Fire gifting confirmation email to the buyer (non-blocking fire-and-forget).
      // Only when email channel is used.
      if (deliveryChannel === "EMAIL" || deliveryChannel === "BOTH") {
        const email = recipientEmail ?? "";
        sendEmail({
          clientId,
          orderNumber,
          templateName:    "gift_sent",
          recipientEmail:  email,
          personalMessage,
          brandName,
          voucherAmount,
        });
      }

      toast({
        title:       "Voucher gifted! 🎁",
        description: result.message,
      });
    } catch (err: any) {
      const status  = err?.response?.status;
      const message = err?.response?.data?.message ?? "Something went wrong. Please try again.";

      if (status === 409) {
        toast({
          title:       "Already used",
          description: message,
          variant:     "destructive",
        });
        // Use the backend's explicit errorCode rather than guessing from the
        // message text - the mirror-image of the same bug fixed in
        // confirmScratch above: "already gifted, cannot scratch" contains
        // the word "scratched", which previously caused an already-GIFTED
        // card to be incorrectly displayed as "SCRATCHED" on a retry.
        const errorCode = err?.response?.data?.errorCode;
        applyTerminal(errorCode === "ALREADY_SCRATCHED" ? "SCRATCHED" : "GIFTED");
      } else {
        toast({
          title:       "Could not gift voucher",
          description: message,
          variant:     "destructive",
        });
      }
    } finally {
      setIsGiftLoading(false);
    }
  };

  return { isScratchLoading, isGiftLoading, confirmScratch, confirmGift };
}
