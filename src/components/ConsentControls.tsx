// src/components/ConsentControls.tsx
// Shared DPDP consent UI: an inline unticked checkbox (spec section 2 — clear
// affirmative action, never pre-ticked) and a confirmation dialog with the
// same rule, for surfaces where an inline checkbox does not fit.
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { CONSENT_TEXTS, recordConsent, type ConsentCode } from "@/lib/consent";
import { useToast } from "@/hooks/use-toast";

interface ConsentCheckboxProps {
  code: ConsentCode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** Inline unticked checkbox with the exact prompt text for `code`. */
export function ConsentCheckbox({
  code,
  checked,
  onCheckedChange,
  disabled,
  className = "",
}: ConsentCheckboxProps) {
  return (
    <label className={`flex cursor-pointer items-start gap-2 text-[11px] leading-[1.45] text-muted-foreground ${className}`}>
      <Checkbox
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="mt-0.5 shrink-0"
        data-testid={`consent-${code}`}
      />
      <span>{CONSENT_TEXTS[code]}</span>
    </label>
  );
}

interface ConsentConfirmDialogProps {
  open: boolean;
  code: ConsentCode;
  screen: string;
  orderNumber?: string;
  /**
   * Write the record on confirm (default true). Set false when the record is
   * written later with the order number (Cart records C3 after the order
   * exists, so the row can carry order_number).
   */
  record?: boolean;
  title?: string;
  onOpenChange: (open: boolean) => void;
  /** Called only after the checkbox was ticked and the record call succeeded. */
  onConfirm: () => void | Promise<void>;
}

/**
 * Confirmation dialog with the exact prompt text for `code`, unticked every
 * time it opens. Confirm stays disabled until ticked; the record is written
 * before onConfirm runs, so a failed record never lets the action through.
 */
export function ConsentConfirmDialog({
  open,
  code,
  screen,
  orderNumber,
  record = true,
  title,
  onOpenChange,
  onConfirm,
}: ConsentConfirmDialogProps) {
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleConfirm = async () => {
    if (!checked || saving) return;
    setSaving(true);
    try {
      if (record) {
        await recordConsent(code, "GRANTED", screen, orderNumber);
      }
      setChecked(false);
      onOpenChange(false);
      await onConfirm();
    } catch {
      toast({
        title: "Could not save your consent",
        description: "Please check your connection and try again.",
        variant: "destructive",
        duration: 4000,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o) setChecked(false); onOpenChange(o); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title ?? "One more confirmation"}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="text-sm text-foreground">
              <label className="flex cursor-pointer items-start gap-2">
                <Checkbox
                  checked={checked}
                  disabled={saving}
                  onCheckedChange={(v) => setChecked(v === true)}
                  className="mt-0.5 shrink-0"
                  data-testid={`consent-dialog-${code}`}
                />
                <span>{CONSENT_TEXTS[code]}</span>
              </label>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <button
            type="button"
            onClick={() => { setChecked(false); onOpenChange(false); }}
            className="h-9 rounded-md border px-4 py-2 text-sm font-medium"
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={!checked || saving}
            className="h-9 rounded-md bg-[#6E1F86] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            data-testid={`consent-confirm-${code}`}
          >
            {saving ? "Saving..." : "Confirm"}
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
