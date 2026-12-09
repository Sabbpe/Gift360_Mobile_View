type OrderState = {
  status?: string;
  payment_method?: string;
  __fetchType?: string;
  items?: { provider_status?: string; providerStatus?: string }[];
};

export function gccIssuanceState(order: OrderState) {
  if ((order.__fetchType || order.payment_method)?.toUpperCase() !== "GCC_QUOTE"
      || order.status?.toUpperCase() !== "PAID") return undefined;
  return (order.items?.[0]?.provider_status || order.items?.[0]?.providerStatus || "GCC_PROCESSING").toUpperCase();
}
