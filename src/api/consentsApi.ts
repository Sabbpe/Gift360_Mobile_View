// src/api/consentsApi.ts
// DPDP consent endpoints (Gift360 DPDP consent developer spec, section 4).
// POST /v1/consents is public: C1 and C6 are recorded before login with the
// anonymous device id. GET /v1/consents/current needs a login.
// ordersApiClient: base is .../api, so paths below start at /v1.
import { ordersApiClient as apiClient } from "@/lib/valuedesignApi";
import { getDeviceId } from "@/lib/deviceId";

export type ConsentCode =
  | "C1" | "C2" | "C3" | "C4" | "C5" | "C6" | "C7"
  | "C8" | "C9" | "C10" | "C11";

export type ConsentAction = "GRANTED" | "WITHDRAWN";

export interface ConsentRecordInput {
  consent_code: ConsentCode;
  action: ConsentAction;
  text_version: string;
  text_sha256: string;
  screen: string;
  order_number?: string;
  /** Device/browser id, used before login (sent in the body: Apache CORS
   *  does not allow custom X-* request headers from the browser). */
  anon_id?: string;
}

export interface ConsentState {
  consent_code: ConsentCode;
  action: ConsentAction;
  text_version: string;
  granted_at?: string;
}

/**
 * Server adds channel, app version, IP and time — those never come from here.
 * No custom headers: the browser would fail Apache's CORS preflight. The
 * anonymous device id travels in the body instead.
 */
export async function recordConsents(records: ConsentRecordInput[]): Promise<void> {
  const anonId = getDeviceId();
  await apiClient.post(
    "/v1/consents",
    records.map((r) => ({ anon_id: anonId, ...r }))
  );
}

/** Latest state per consent code for the logged-in user. */
export async function getCurrentConsents(): Promise<ConsentState[]> {
  const { data } = await apiClient.get<{ success: boolean; consents: ConsentState[] }>(
    "/v1/consents/current"
  );
  return data?.consents ?? [];
}
