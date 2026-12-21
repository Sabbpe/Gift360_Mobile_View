// src/lib/consent.ts
// DPDP consent strings, versions and recording helpers (Gift360 DPDP consent
// developer spec, section 3/4). The wording comes from the Consent Framework
// in Gift360 Legal Pack v2, Part 3 — the legal source of truth: if this file
// and that text differ, the legal text wins.
//
// Any change to a string creates a new version number and needs legal sign-off.
// The hash recorded with each consent is of the exact text shown, so a later
// edit cannot be passed off as the old text (QA test 13).
import {
  recordConsents,
  getCurrentConsents,
  type ConsentAction,
  type ConsentCode,
  type ConsentRecordInput,
  type ConsentState,
} from "@/api/consentsApi";

export type { ConsentAction, ConsentCode, ConsentState };

/** Exact prompt texts, as written in the spec. Do not edit without sign-off. */
export const CONSENT_TEXTS: Record<string, string> = {
  C1: "I have read and agree to the Terms of Use and Privacy Policy of Gift360 and consent to processing of my personal data for account creation, orders, payments, delivery of Vouchers, fraud prevention and legal compliance.",
  C2: "I confirm I have the Recipient\u2019s consent to share their contact details with Gift360 solely to deliver this Voucher.",
  C3: "I understand that Gift360 is a distribution partner, that Vouchers are digital, non-cancellable and non-refundable once delivered, and that redemption and service are governed by the issuing Brand\u2019s terms and not the responsibility of One78 SabbPe Technology Solutions India Pvt. Ltd.",
  C4: "I authorise Gift360 to share my identifier with the Reward Partner (for example Flipkart SuperCoin) to check, hold and use my points for this order.",
  C5: "I agree to receive offers and updates by email, SMS, WhatsApp and push.",
  C6: "I allow optional analytics and personalisation to improve my experience.",
  C7: "To keep your payment safe, we may check where you are paying from. Share your location, or enter your PIN code instead. We use it only for fraud checks, delete exact coordinates after 90 days, and never send them to the payment gateway.",
};

/** Versions of the strings above (spec section 4: text_version, e.g. C1-v1). */
export const CONSENT_VERSIONS: Record<string, string> = {
  C1: "C1-v1",
  C2: "C2-v1",
  C3: "C3-v1",
  C4: "C4-v1",
  C5: "C5-v1",
  C6: "C6-v1",
  C7: "C7-v1",
};

/** Sign-up notice shown above the mobile number field, before C1 (spec section 3). */
export const SIGNUP_NOTICE =
  "Your data, your choice. One78 SabbPe Technology Solutions India Pvt. Ltd. (Gift360) " +
  "will use your mobile number, email and order details to create your account, take " +
  "payments, deliver vouchers, prevent fraud and meet legal requirements. We share them " +
  "only with partners who help us do this. You can see, correct or delete your data, or " +
  "withdraw consent, at any time in Settings, Privacy, or at privacy@sabbpe.com. " +
  "Complaints: Suresh S, CFO, privacy@sabbpe.com, or the Data Protection Board of India. " +
  "Read the full Privacy Policy and Terms.";

/** Age gate on the C1 screen (Terms: users aged 18 and over). */
export const AGE_GATE_TEXT = "I am 18 years or older";

/** Notice for the first message and the voucher page footer (spec section 6). */
export const recipientNotice = (senderName: string, privacyPolicyUrl: string) =>
  `${senderName || "Someone"} sent you a Gift360 voucher. Gift360 (One78 SabbPe ` +
  `Technology Solutions India Pvt. Ltd.) uses your number or email only to deliver it. ` +
  `To stop messages or have your details erased, write to privacy@sabbpe.com. ` +
  `Privacy Policy: ${privacyPolicyUrl}`;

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
      JSON.stringify({ action, textVersion: CONSENT_VERSIONS[code], at: new Date().toISOString() })
    );
  } catch {
    // storage full/blocked: the server row is the source of truth anyway
  }
}

export function hasLocalGrant(code: string): boolean {
  return getLocalConsent(code)?.action === "GRANTED";
}

/** SHA-256 of the exact text shown, hex. Used as the consent proof hash. */
export async function hashConsentText(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function buildRecord(
  code: ConsentCode,
  action: ConsentAction,
  screen: string,
  orderNumber?: string
): Promise<ConsentRecordInput> {
  const text = CONSENT_TEXTS[code];
  if (!text) throw new Error(`Unknown consent code: ${code}`);
  return {
    consent_code: code,
    action,
    text_version: CONSENT_VERSIONS[code],
    text_sha256: await hashConsentText(text),
    screen,
    ...(orderNumber ? { order_number: orderNumber } : {}),
  };
}

/**
 * Record one consent on the server and remember it locally (the local copy is
 * re-recorded with the login so pre-login rows gain a client id — the log is
 * append-only, so linking happens by appending a new row).
 */
export async function recordConsent(
  code: ConsentCode,
  action: ConsentAction,
  screen: string,
  orderNumber?: string
): Promise<void> {
  await recordConsents([await buildRecord(code, action, screen, orderNumber)]);
  setLocalConsent(code, action);
}

/** Fire-and-forget variant for non-blocking prompts (C5 after-order card). */
export function recordConsentQuietly(
  code: ConsentCode,
  action: ConsentAction,
  screen: string,
  orderNumber?: string
): void {
  recordConsent(code, action, screen, orderNumber).catch((err) =>
    console.warn("consent record failed", code, err)
  );
}

/**
 * After login, re-record consents given before login (C1, C6) so the server
 * has a row under this account — used by Settings and the existing-user step.
 */
export async function syncPreLoginConsents(current: ConsentState[]): Promise<boolean> {
  const codes: ConsentCode[] = ["C1", "C6"];
  const missing = codes.filter((code) => {
    const local = getLocalConsent(code);
    if (!local) return false;
    return !current.some((s) => s.consent_code === code);
  });
  if (missing.length === 0) return false;
  await recordConsents(
    await Promise.all(
      missing.map((code) =>
        buildRecord(code, getLocalConsent(code)!.action, "settings")
      )
    )
  );
  return true;
}

/** Server-side current state as a map for quick checks. */
export function toConsentMap(states: ConsentState[]): Record<string, ConsentState> {
  return Object.fromEntries(states.map((s) => [s.consent_code, s]));
}

/** Best-effort removal of analytics/advertising cookies on C6 withdrawal (spec section 5). */
export function clearAnalyticsCookies(): void {
  if (typeof document === "undefined") return;
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((n) => /^(_ga|_gid|_gat|_clck|_clsk|clarity|_hj|_fbp|_fbc)/i.test(n));
  const domains = [window.location.hostname, "." + window.location.hostname];
  const paths = ["/", window.location.pathname];
  names.forEach((name) => {
    domains.forEach((domain) => {
      paths.forEach((path) => {
        document.cookie = `${name}=; domain=${domain}; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      });
    });
  });
}

/** Called by tracking.js after C6 is granted (no-op when it never loaded). */
export function enableTrackingNow(): void {
  const w = window as Window & { g360EnableTracking?: () => void };
  w.g360EnableTracking?.();
}

export { getCurrentConsents, recordConsents };
export type { ConsentRecordInput };
