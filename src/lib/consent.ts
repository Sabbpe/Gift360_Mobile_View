// Gift360 sign-up/login consent (C1) only.
// Text is the approved C1 wording from Gift360 Legal Pack v2, Part 3.
import {
  recordConsents,
  getCurrentConsents,
  type ConsentAction,
  type ConsentCode,
  type ConsentRecordInput,
  type ConsentState,
} from "@/api/consentsApi";

export type { ConsentAction, ConsentCode, ConsentState };

export const CONSENT_TEXTS: Record<"C1", string> = {
  C1: "I have read and agree to the Terms of Use and Privacy Policy of Gift360 and consent to processing of my personal data for account creation, orders, payments, delivery of Vouchers, fraud prevention and legal compliance.",
};

export const CONSENT_VERSIONS: Record<"C1", string> = {
  C1: "C1-v1",
};

export const AGE_GATE_TEXT = "I am 18 years or older";

const LOCAL_PREFIX = "g360.consent.";

interface LocalConsent {
  action: ConsentAction;
  textVersion: string;
  at: string;
}

export function getLocalConsent(code: string): LocalConsent | null {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + code);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalConsent;
    return parsed && (parsed.action === "GRANTED" || parsed.action === "WITHDRAWN")
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function setLocalConsent(code: string, action: ConsentAction): void {
  try {
    localStorage.setItem(
      LOCAL_PREFIX + code,
      JSON.stringify({ action, textVersion: CONSENT_VERSIONS.C1, at: new Date().toISOString() })
    );
  } catch {
    // The server row is the source of truth if browser storage is unavailable.
  }
}

export function hasLocalGrant(code: string): boolean {
  return getLocalConsent(code)?.action === "GRANTED";
}

/** SHA-256 of the exact C1 text shown, stored with the consent proof. */
export async function hashConsentText(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function recordConsent(
  code: ConsentCode,
  action: ConsentAction,
  screen: string,
  orderNumber?: string
): Promise<void> {
  if (code !== "C1") throw new Error("Only C1 consent is enabled in this rollout");
  await recordConsents([{
    consent_code: "C1",
    action,
    text_version: CONSENT_VERSIONS.C1,
    text_sha256: await hashConsentText(CONSENT_TEXTS.C1),
    screen,
    ...(orderNumber ? { order_number: orderNumber } : {}),
  }]);
  setLocalConsent("C1", action);
}

/** Record a pre-login C1 under the account after successful sign-up/login. */
export async function syncPreLoginConsents(current: ConsentState[]): Promise<boolean> {
  const local = getLocalConsent("C1");
  if (!local || current.some((state) => state.consent_code === "C1")) return false;
  await recordConsent("C1", local.action, "signup");
  return true;
}

export function toConsentMap(states: ConsentState[]): Record<string, ConsentState> {
  return Object.fromEntries(states.map((state) => [state.consent_code, state]));
}

export { getCurrentConsents, recordConsents };
export type { ConsentRecordInput };
