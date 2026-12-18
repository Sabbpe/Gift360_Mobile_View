type UnknownRecord = Record<string, unknown>;

export const ORDER_TAMPERED_EVENT = "gift360:order-tampered";

const asRecord = (value: unknown): UnknownRecord | undefined =>
  value && typeof value === "object" ? (value as UnknownRecord) : undefined;

/** True when an API response explicitly marks an order as tampered. */
export function isOrderTamperingSignal(value: unknown): boolean {
  const root = asRecord(value);
  if (!root) return false;
  if (root.orderTampered === true) return true;

  const response = asRecord(root.response);
  const body = asRecord(response?.data) ?? asRecord(root.data) ?? root;
  const details = asRecord(body.orderDetails) ?? asRecord(body.order);
  const error = asRecord(body.error);

  if (body.tampered === true || body.isTampered === true || details?.tampered === true) {
    return true;
  }

  const markers = [
    body.status,
    body.orderStatus,
    body.errorCode,
    body.code,
    details?.status,
    details?.errorCode,
    error?.status,
    error?.code,
  ];

  return markers.some(
    (marker) => typeof marker === "string" && /(?:^|[_\s-])TAMPER(?:ED)?(?:$|[_\s-])/i.test(marker.trim())
  );
}

export function notifyOrderTampered(value: unknown, orderNumber?: string): boolean {
  if (!isOrderTamperingSignal(value) || typeof window === "undefined") return false;

  const root = asRecord(value);
  const response = asRecord(root?.response);
  const body = asRecord(response?.data) ?? asRecord(root?.data) ?? root;
  const details = asRecord(body?.orderDetails) ?? asRecord(body?.order);
  const resolvedOrderNumber =
    orderNumber ??
    (typeof body?.orderNumber === "string" ? body.orderNumber : undefined) ??
    (typeof details?.orderNumber === "string" ? details.orderNumber : undefined);

  window.dispatchEvent(
    new CustomEvent(ORDER_TAMPERED_EVENT, { detail: { orderNumber: resolvedOrderNumber } })
  );
  return true;
}
